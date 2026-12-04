import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'
import { createTestUser, day } from './helpers.js'

const market = {
  type: 'SAIDA',
  amount: 150.5,
  description: 'Supermercado',
  date: '2026-11-20',
  categoryId: 'cat-alimentacao',
}

let owner
beforeEach(async () => {
  owner = await createTestUser()
})

/** Aporte (SAIDA) ou resgate (ENTRADA) com a meta e o vínculo, como a tela de Metas vai criar. */
async function seedGoalTransaction(type, amount) {
  const goal = await prisma.goal.create({
    data: {
      userId: owner.user.id,
      name: 'Viagem',
      targetAmount: 5000,
      deadline: day('2027-06-30'),
    },
  })
  const transaction = await prisma.transaction.create({
    data: {
      userId: owner.user.id,
      categoryId: 'cat-metas-reserva',
      type,
      amount,
      description: `${type === 'SAIDA' ? 'Aporte' : 'Resgate'}: Viagem`,
      date: day('2026-11-10'),
    },
  })
  const contribution = await prisma.goalContribution.create({
    data: {
      goalId: goal.id,
      amount: type === 'SAIDA' ? amount : -amount,
      date: transaction.date,
      source: 'TRANSACAO',
      transactionId: transaction.id,
    },
  })
  return { transaction, contribution }
}

const goalBody = (transaction, amount) => ({
  type: transaction.type,
  amount,
  description: transaction.description,
  date: '2026-11-12',
  categoryId: 'cat-metas-reserva',
})

describe('transações (BE06) no banco real', () => {
  it('cria, lê, edita e exclui', async () => {
    const created = await owner.api.post('/api/transactions', market)
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject(market)

    const saved = await prisma.transaction.findUnique({ where: { id: created.body.id } })
    expect(saved.date).toEqual(day('2026-11-20')) // só o dia, sem horário
    expect(saved.amount.toString()).toBe('150.5') // Decimal(12,2)

    expect((await owner.api.get(`/api/transactions/${created.body.id}`)).body).toEqual(created.body)

    const edited = await owner.api.put(`/api/transactions/${created.body.id}`, {
      ...market,
      amount: 10.005,
      date: '2026-12-31',
    })
    expect(edited.body).toMatchObject({ amount: 10.01, date: '2026-12-31' })

    expect((await owner.api.delete(`/api/transactions/${created.body.id}`)).status).toBe(204)
    expect(await prisma.transaction.count({ where: { userId: owner.user.id } })).toBe(0)
  })

  it('valida os campos e o tipo da categoria', async () => {
    const invalid = await owner.api.post('/api/transactions', { type: 'X', amount: -1 })
    const otherType = await owner.api.post('/api/transactions', {
      ...market,
      categoryId: 'cat-salario',
    })
    const goalCategory = await owner.api.post('/api/transactions', {
      ...market,
      categoryId: 'cat-metas-reserva',
    })

    expect(invalid.status).toBe(400)
    expect(otherType.status).toBe(400)
    expect(goalCategory.status).toBe(400)
    expect(await prisma.transaction.count({ where: { userId: owner.user.id } })).toBe(0)
  })

  it('editar a transação de um aporte atualiza o aporte; a de um resgate fica negativa', async () => {
    const aporte = await seedGoalTransaction('SAIDA', 600)
    const resgate = await seedGoalTransaction('ENTRADA', 200)

    await owner.api.put(
      `/api/transactions/${aporte.transaction.id}`,
      goalBody(aporte.transaction, 750),
    )
    await owner.api.put(
      `/api/transactions/${resgate.transaction.id}`,
      goalBody(resgate.transaction, 250),
    )

    const [a, r] = await Promise.all(
      [aporte, resgate].map(({ contribution }) =>
        prisma.goalContribution.findUnique({ where: { id: contribution.id } }),
      ),
    )
    expect(Number(a.amount)).toBe(750)
    expect(a.date).toEqual(day('2026-11-12'))
    expect(Number(r.amount)).toBe(-250)
  })

  it('a transação de um aporte não muda de tipo nem de categoria', async () => {
    const { transaction } = await seedGoalTransaction('SAIDA', 600)
    const response = await owner.api.put(`/api/transactions/${transaction.id}`, {
      ...market,
      amount: 600,
    })
    expect(response.status).toBe(400)
  })

  it('excluir apaga o aporte ligado e devolve a conta paga para Pendente, juntos', async () => {
    const { transaction, contribution } = await seedGoalTransaction('SAIDA', 600)
    await owner.api.delete(`/api/transactions/${transaction.id}`)
    expect(await prisma.goalContribution.findUnique({ where: { id: contribution.id } })).toBeNull()

    const paid = (await owner.api.post('/api/transactions', market)).body
    const bill = await prisma.bill.create({
      data: {
        userId: owner.user.id,
        categoryId: 'cat-alimentacao',
        type: 'PAGAR',
        description: 'Mercado do mês',
        amount: 150.5,
        dueDate: day('2026-11-20'),
        paidAt: day('2026-11-20'),
        transactionId: paid.id,
      },
    })
    await owner.api.delete(`/api/transactions/${paid.id}`)
    expect(await prisma.bill.findUnique({ where: { id: bill.id } })).toMatchObject({
      paidAt: null,
      transactionId: null,
    })
  })
})

describe('listagem de transações (BE07) no banco real', () => {
  const rows = [
    ['ENTRADA', 6200, 'Salário', '2026-11-05', 'cat-salario'],
    ['SAIDA', 420, 'Supermercado', '2026-11-03', 'cat-alimentacao'],
    ['SAIDA', 380, 'supermercado do bairro', '2026-11-17', 'cat-alimentacao'],
    ['SAIDA', 62, 'Cinema', '2026-11-19', 'cat-lazer'],
    ['SAIDA', 189, 'Curso online', '2026-10-07', 'cat-educacao'],
    ['SAIDA', 230, 'Combustível', '2026-10-08', 'cat-transporte'],
  ]

  beforeEach(async () => {
    for (const [type, amount, description, date, categoryId] of rows) {
      await owner.api.post('/api/transactions', { type, amount, description, date, categoryId })
    }
  })

  const list = async (query = '') => (await owner.api.get(`/api/transactions${query}`)).body
  const descriptions = (body) => body.data.map((t) => t.description)

  it('padrão: data decrescente, com a categoria e o total', async () => {
    const body = await list()
    expect(body.data.map((t) => t.date)).toEqual([
      '2026-11-19',
      '2026-11-17',
      '2026-11-05',
      '2026-11-03',
      '2026-10-08',
      '2026-10-07',
    ])
    expect(body.data[0].category).toEqual({ name: 'Lazer', color: expect.any(String) })
    expect(body.meta).toEqual({
      page: 1,
      pageSize: 20,
      total: 6,
      totals: { income: 6200, expense: 1281, balance: 4919 },
    })
  })

  it('os totais somam todo o filtro, não só a página (INT03)', async () => {
    const body = await list('?from=2026-11-01&to=2026-11-30&pageSize=1')
    expect(body.data).toHaveLength(1)
    expect(body.meta.totals).toEqual({ income: 6200, expense: 862, balance: 5338 })
    expect((await list('?q=nada-com-isso')).meta.totals).toEqual({
      income: 0,
      expense: 0,
      balance: 0,
    })
  })

  it('filtros de período, tipo, categorias e valor', async () => {
    expect((await list('?from=2026-11-01&to=2026-11-30')).meta.total).toBe(4)
    expect(descriptions(await list('?type=ENTRADA'))).toEqual(['Salário'])
    expect((await list('?categoryIds=cat-lazer,cat-educacao')).meta.total).toBe(2)
    expect(
      descriptions(await list('?minAmount=200&maxAmount=420&sortBy=amount&order=asc')),
    ).toEqual(['Combustível', 'supermercado do bairro', 'Supermercado'])
  })

  it('busca na descrição sem diferenciar maiúsculas', async () => {
    expect((await list('?q=SUPERMERCADO')).meta.total).toBe(2)
  })

  it('ordena pelo nome da categoria', async () => {
    const names = (await list('?sortBy=category&order=asc')).data.map((t) => t.category.name)
    expect(names).toEqual([
      'Alimentação',
      'Alimentação',
      'Educação',
      'Lazer',
      'Salário',
      'Transporte',
    ])
  })

  it('paginação estável: as páginas juntas formam a lista inteira, sem repetir', async () => {
    const all = (await list('?sortBy=category')).data.map((t) => t.id)
    const pages = []
    for (let page = 1; page <= 3; page++) {
      pages.push(...(await list(`?sortBy=category&pageSize=2&page=${page}`)).data.map((t) => t.id))
    }
    expect(pages).toEqual(all)
  })

  it('parâmetros inválidos → 400', async () => {
    const response = await owner.api.get('/api/transactions?minAmount=500&maxAmount=100')
    expect(response.status).toBe(400)
  })
})
