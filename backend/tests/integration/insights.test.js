import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'
import { addMonths, currentMonth } from '../../src/rules/period.js'
import { createTestUser } from './helpers.js'

let owner
beforeEach(async () => {
  owner = await createTestUser()
})

const add = (type, amount, date, categoryId, description = 'Gasto') =>
  owner.api.post('/api/transactions', { type, amount, description, date, categoryId })

async function seed() {
  for (const m of ['2026-08', '2026-09', '2026-10']) {
    await add('ENTRADA', 5000, `${m}-05`, 'cat-salario', 'Salário')
    await add('SAIDA', 300, `${m}-10`, 'cat-alimentacao', `Mercado ${m}`) // nomes diferentes: não é recorrente
    await add('SAIDA', 55.9, `${m}-06`, 'cat-assinaturas', 'Netflix')
  }
  await add('ENTRADA', 5000, '2026-11-05', 'cat-salario', 'Salário')
  await add('SAIDA', 600, '2026-11-10', 'cat-alimentacao', 'Mercado 2026-11') // o dobro da média
  await add('SAIDA', 55.9, '2026-11-06', 'cat-assinaturas', 'Netflix')
}

/** Quantas linhas cada tabela tem: para provar que a rota não grava nada. */
const snapshot = async () =>
  Object.fromEntries(
    await Promise.all(
      [
        'user',
        'category',
        'transaction',
        'goal',
        'goalContribution',
        'budget',
        'bill',
        'dismissedAlert',
      ].map(async (table) => [table, await prisma[table].count()]),
    ),
  )

describe('insights (BE17) no banco real', () => {
  it('do maior impacto para o menor, no formato da issue', async () => {
    await seed()
    const response = await owner.api.get('/api/insights?month=2026-11')

    expect(response.status).toBe(200)
    expect(response.body.map((i) => i.type)).toEqual([
      'taxa-poupanca',
      'variacao-categoria',
      'gasto-recorrente',
    ])
    expect(response.body[1]).toEqual({
      type: 'variacao-categoria',
      title: 'Mais gasto em Alimentação',
      message: 'Você gastou 100% a mais em Alimentação que sua média (R$ 600,00 contra R$ 300,00).',
      impact: 300,
    })
    expect(
      response.body.every((item, i, list) => i === 0 || list[i - 1].impact >= item.impact),
    ).toBe(true)
  })

  it('a meta ativa entra com o ritmo para cumprir o prazo', async () => {
    await owner.api.post('/api/goals', {
      name: 'Viagem',
      targetAmount: 6000,
      deadline: `${addMonths(currentMonth(), 3)}-15`,
      initialAmount: 1200,
    })
    const [insight] = (await owner.api.get('/api/insights')).body
    expect(insight).toMatchObject({
      type: 'ritmo-meta',
      title: 'Ritmo da meta "Viagem"',
      impact: 1600,
    })
  })

  it('o limite reduz a lista', async () => {
    await seed()
    expect((await owner.api.get('/api/insights?month=2026-11&limit=1')).body).toHaveLength(1)
  })

  it('sem dados suficientes, a lista vem vazia', async () => {
    expect((await owner.api.get('/api/insights?month=2026-11')).body).toEqual([])
    await add('SAIDA', 10, '2026-11-10', 'cat-lazer') // uma despesa sozinha não basta
    expect((await owner.api.get('/api/insights?month=2026-11')).body).toEqual([])
  })

  it('só lê: o banco fica igual depois da consulta (RN21.3)', async () => {
    await seed()
    const before = await snapshot()
    await owner.api.get('/api/insights?month=2026-11')
    await owner.api.get('/api/insights')
    expect(await snapshot()).toEqual(before)
  })

  it('cada usuário vê só os próprios insights', async () => {
    await seed()
    const bruno = await createTestUser()
    expect((await bruno.api.get('/api/insights?month=2026-11')).body).toEqual([])
  })
})
