import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'
import { createTestUser, day } from './helpers.js'

let owner
beforeEach(async () => {
  owner = await createTestUser()
})

const add = (type, amount, date, categoryId) =>
  owner.api.post('/api/transactions', { type, amount, description: 'Teste', date, categoryId })
const addGoalTransaction = (type, amount, date) =>
  prisma.transaction.create({
    data: {
      userId: owner.user.id,
      categoryId: 'cat-metas-reserva',
      type,
      amount,
      description: 'Meta',
      date: day(date),
    },
  })

async function seed() {
  await add('ENTRADA', 6200, '2026-10-05', 'cat-salario')
  await add('SAIDA', 1800, '2026-10-10', 'cat-moradia')
  await add('SAIDA', 420.5, '2026-10-31', 'cat-alimentacao') // último dia do mês
  await add('ENTRADA', 6200, '2026-11-05', 'cat-salario')
  await add('ENTRADA', 970, '2026-11-18', 'cat-freelance')
  await add('SAIDA', 1800, '2026-11-01', 'cat-moradia') // primeiro dia do mês
  await add('SAIDA', 435, '2026-11-03', 'cat-alimentacao')
  await add('SAIDA', 370, '2026-11-17', 'cat-alimentacao')
  await add('SAIDA', 180, '2026-11-27', 'cat-lazer')
  await add('SAIDA', 85.9, '2026-11-14', 'cat-saude')
  await add('SAIDA', 255, '2026-11-08', 'cat-transporte')
  await add('SAIDA', 189, '2026-11-07', 'cat-educacao')
  await addGoalTransaction('SAIDA', 600, '2026-11-06') // aporte: fica fora
  await addGoalTransaction('ENTRADA', 200, '2026-11-20') // resgate: fica fora
}

describe('relatório por categoria (BE16) no banco real', () => {
  it('receitas e despesas por categoria no período, com total, % e quantidade', async () => {
    await seed()
    const response = await owner.api.get('/api/reports/categories?from=2026-11-01&to=2026-11-30')

    expect(response.status).toBe(200)
    expect(response.body.totals).toEqual({ income: 7170, expense: 3314.9, result: 3855.1 })
    expect(response.body.incomes.map((r) => [r.name, r.total, r.count])).toEqual([
      ['Salário', 6200, 1],
      ['Freelance', 970, 1],
    ])
    expect(response.body.expenses[0]).toEqual({
      categoryId: 'cat-moradia',
      name: 'Moradia',
      color: expect.any(String),
      total: 1800,
      count: 1,
      percent: expect.closeTo(54.3, 1),
    })
    expect(response.body.expenses.find((r) => r.name === 'Alimentação')).toMatchObject({
      total: 805,
      count: 2,
    })
    expect(response.body.expenses.some((r) => r.categoryId === 'cat-metas-reserva')).toBe(false)
  })

  it('qualquer intervalo: um dia só, ou atravessando meses', async () => {
    await seed()
    const oneDay = (await owner.api.get('/api/reports/categories?from=2026-10-31&to=2026-11-01'))
      .body
    expect(oneDay.expenses.map((r) => [r.name, r.total])).toEqual([
      ['Moradia', 1800],
      ['Alimentação', 420.5],
    ])
  })

  it('período sem dados: zeros e listas vazias', async () => {
    await seed()
    expect(
      (await owner.api.get('/api/reports/categories?from=2025-01-01&to=2025-06-30')).body,
    ).toEqual({
      from: '2025-01-01',
      to: '2025-06-30',
      totals: { income: 0, expense: 0, result: 0 },
      expenses: [],
      incomes: [],
    })
  })

  it('data inicial depois da final ou mais de 24 meses → 400', async () => {
    const inverted = await owner.api.get('/api/reports/categories?from=2026-12-01&to=2026-11-01')
    const tooLong = await owner.api.get('/api/reports/categories?from=2024-01-01&to=2026-12-31')
    expect(inverted.status).toBe(400)
    expect(tooLong.status).toBe(400)
  })
})

describe('comparação entre meses (BE16) no banco real', () => {
  it('por mês: receitas, despesas, resultado, taxa de poupança, 5 maiores e variação', async () => {
    await seed()
    const response = await owner.api.get('/api/reports/compare?months=2026-11,2026-10')

    expect(response.status).toBe(200)
    const [october, november] = response.body
    expect(october).toMatchObject({
      month: '2026-10',
      income: 6200,
      expense: 2220.5,
      result: 3979.5,
      savingsRate: expect.closeTo(64.19, 2),
      variation: null,
    })
    expect(november).toMatchObject({ month: '2026-11', income: 7170, expense: 3314.9 })
    expect(november.topCategories.map((c) => c.name)).toEqual([
      'Moradia',
      'Alimentação',
      'Transporte',
      'Educação',
      'Lazer',
    ])
    expect(november.variation.income).toEqual({ absolute: 970, percent: expect.closeTo(15.65, 2) })
    expect(november.variation.expense.absolute).toBe(1094.4)
    expect(november.variation.savingsRate).toBeCloseTo(53.77 - 64.19, 1)
  })

  it('mês sem dados aparece com zeros', async () => {
    await seed()
    const [, , december] = (
      await owner.api.get('/api/reports/compare?months=2026-10,2026-11,2026-12')
    ).body
    expect(december).toMatchObject({
      month: '2026-12',
      income: 0,
      expense: 0,
      result: 0,
      savingsRate: null,
      topCategories: [],
    })
  })

  it('menos de 2 ou mais de 6 meses → 400', async () => {
    expect((await owner.api.get('/api/reports/compare?months=2026-11')).status).toBe(400)
    const seven = ['05', '06', '07', '08', '09', '10', '11'].map((m) => `2026-${m}`).join(',')
    expect((await owner.api.get(`/api/reports/compare?months=${seven}`)).status).toBe(400)
  })

  it('cada usuário vê só os próprios dados', async () => {
    await seed()
    const bruno = await createTestUser()
    const report = (await bruno.api.get('/api/reports/categories?from=2026-10-01&to=2026-11-30'))
      .body
    expect(report.totals).toEqual({ income: 0, expense: 0, result: 0 })
    const compare = (await bruno.api.get('/api/reports/compare?months=2026-10,2026-11')).body
    expect(compare.every((m) => m.income === 0 && m.expense === 0)).toBe(true)
  })
})
