import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'
import { createTestUser, day } from './helpers.js'

let owner
beforeEach(async () => {
  owner = await createTestUser()
})

const spend = (amount, categoryId, date = '2026-11-10') =>
  owner.api.post('/api/transactions', {
    type: 'SAIDA',
    amount,
    description: 'Gasto',
    date,
    categoryId,
  })
const save = (month, items) => owner.api.put(`/api/budgets/${month}`, { items })
const usage = async (month = '2026-11') => (await owner.api.get(`/api/budgets?month=${month}`)).body

describe('orçamento mensal (BE13) no banco real', () => {
  it('salva os limites e mostra gasto, %, status, totais e o que não tem limite', async () => {
    await spend(1200, 'cat-alimentacao')
    await spend(320.5, 'cat-lazer')
    await spend(80, 'cat-transporte') // sem limite
    await spend(999, 'cat-alimentacao', '2026-10-10') // outro mês: não conta
    await owner.api.post('/api/transactions', {
      type: 'ENTRADA',
      amount: 6000,
      description: 'Salário',
      date: '2026-11-05',
      categoryId: 'cat-salario',
    })

    const response = await save('2026-11', [
      { categoryId: 'cat-alimentacao', limit: 1500 },
      { categoryId: 'cat-lazer', limit: 300 },
      { categoryId: 'cat-saude', limit: 250 },
    ])
    expect(response.status).toBe(200)
    expect(response.body.month).toBe('2026-11')
    expect(
      response.body.items.map((i) => [i.category.name, i.limit, i.spent, i.percent, i.status]),
    ).toEqual([
      ['Alimentação', 1500, 1200, 80, 'PROXIMO'],
      ['Lazer', 300, 320.5, expect.closeTo(106.83, 2), 'ESTOURADO'],
      ['Saúde', 250, 0, 0, 'DENTRO'],
    ])
    expect(response.body.items[0].category).toEqual({
      id: 'cat-alimentacao',
      name: 'Alimentação',
      color: expect.any(String),
    })
    expect(response.body.totals).toMatchObject({ limit: 2050, spent: 1520.5, remaining: 529.5 })
    expect(response.body.unbudgeted).toEqual([
      { category: expect.objectContaining({ id: 'cat-transporte' }), spent: 80 },
    ])
    expect(await usage()).toEqual(response.body) // o GET devolve o mesmo
  })

  it('aportes em "Metas/Reserva" não contam como gasto', async () => {
    await prisma.transaction.create({
      data: {
        userId: owner.user.id,
        categoryId: 'cat-metas-reserva',
        type: 'SAIDA',
        amount: 600,
        description: 'Aporte: Viagem',
        date: day('2026-11-06'),
      },
    })
    expect((await usage()).unbudgeted).toEqual([])
  })

  it('o PUT troca todos os limites do mês: cria, atualiza e remove', async () => {
    await save('2026-11', [
      { categoryId: 'cat-alimentacao', limit: 1500 },
      { categoryId: 'cat-lazer', limit: 300 },
    ])
    await save('2026-11', [
      { categoryId: 'cat-alimentacao', limit: 1800 },
      { categoryId: 'cat-moradia', limit: 2200 },
    ])

    const saved = await prisma.budget.findMany({
      where: { userId: owner.user.id, month: '2026-11' },
      orderBy: { categoryId: 'asc' },
    })
    expect(saved.map((b) => [b.categoryId, Number(b.limit)])).toEqual([
      ['cat-alimentacao', 1800],
      ['cat-moradia', 2200],
    ])
    await save('2026-11', [])
    expect((await usage()).items).toEqual([])
  })

  it('categoria de receita, "Metas/Reserva" ou de outro usuário → 400, sem salvar nada', async () => {
    const bruno = await createTestUser()
    const brunoCategory = (
      await bruno.api.post('/api/categories', { name: 'Pets', type: 'SAIDA', color: '#ec4899' })
    ).body

    const response = await save('2026-11', [
      { categoryId: 'cat-alimentacao', limit: 100 },
      { categoryId: 'cat-salario', limit: 100 },
      { categoryId: 'cat-metas-reserva', limit: 100 },
      { categoryId: brunoCategory.id, limit: 100 },
    ])
    expect(response.status).toBe(400)
    expect(response.body.error.details.map((d) => d.field)).toEqual([
      'cat-salario',
      'cat-metas-reserva',
      brunoCategory.id,
    ])
    expect(await prisma.budget.count({ where: { userId: owner.user.id } })).toBe(0)
  })

  it('aceita categorias de despesa criadas pelo próprio usuário', async () => {
    const pets = (
      await owner.api.post('/api/categories', { name: 'Pets', type: 'SAIDA', color: '#ec4899' })
    ).body
    await spend(90, pets.id)
    const { body } = await save('2026-11', [{ categoryId: pets.id, limit: 100 }])
    expect(body.items[0]).toMatchObject({
      category: { name: 'Pets' },
      spent: 90,
      status: 'PROXIMO',
    })
  })

  it('copia o mês anterior, trocando o que havia (RN23.3)', async () => {
    await save('2026-10', [
      { categoryId: 'cat-alimentacao', limit: 1500 },
      { categoryId: 'cat-lazer', limit: 300 },
    ])
    await save('2026-11', [{ categoryId: 'cat-moradia', limit: 2000 }])

    const response = await owner.api.post('/api/budgets/2026-11/copy-previous')
    expect(response.status).toBe(200)
    expect(response.body.items.map((i) => [i.category.id, i.limit])).toEqual([
      ['cat-alimentacao', 1500],
      ['cat-lazer', 300],
    ])
    // O mês anterior continua igual
    expect((await usage('2026-10')).items).toHaveLength(2)
  })

  it('copiar quando o mês anterior não tem orçamento → 404', async () => {
    const response = await owner.api.post('/api/budgets/2027-01/copy-previous')
    expect(response.status).toBe(404)
    expect(response.body.error.message).toBe('O mês anterior não tem orçamento para copiar.')
  })

  it('cada usuário só vê e altera o próprio orçamento', async () => {
    await save('2026-11', [{ categoryId: 'cat-lazer', limit: 300 }])
    const bruno = await createTestUser()

    expect((await bruno.api.get('/api/budgets?month=2026-11')).body.items).toEqual([])
    await bruno.api.put('/api/budgets/2026-11', { items: [] })
    expect((await usage()).items).toHaveLength(1)
  })
})
