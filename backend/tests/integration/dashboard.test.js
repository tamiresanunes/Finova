import { describe, expect, it } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'
import { createTestUser, day } from './helpers.js'

const add = (api, type, amount, date, categoryId) =>
  api.post('/api/transactions', { type, amount, description: 'Teste', date, categoryId })

describe('resumo do dashboard (BE09) no banco real', () => {
  it('saldo de todos os meses e receitas e despesas só do mês escolhido', async () => {
    const { api } = await createTestUser()
    await add(api, 'ENTRADA', 5000, '2026-10-05', 'cat-salario')
    await add(api, 'SAIDA', 1500.4, '2026-10-10', 'cat-alimentacao')
    await add(api, 'ENTRADA', 5000, '2026-11-05', 'cat-salario')
    await add(api, 'SAIDA', 0.1, '2026-11-01', 'cat-alimentacao')
    await add(api, 'SAIDA', 0.2, '2026-11-30', 'cat-alimentacao') // último dia do mês entra
    await add(api, 'SAIDA', 999, '2026-12-01', 'cat-alimentacao') // primeiro dia do seguinte não

    const november = (await api.get('/api/dashboard/summary?month=2026-11')).body
    expect(november).toEqual({
      month: '2026-11',
      balance: 7500.3,
      monthIncome: 5000,
      monthExpense: 0.3,
    })

    const october = (await api.get('/api/dashboard/summary?month=2026-10')).body
    expect(october).toMatchObject({ balance: 7500.3, monthIncome: 5000, monthExpense: 1500.4 })
  })

  it('saldo negativo e mês sem transações', async () => {
    const { api } = await createTestUser()
    await add(api, 'SAIDA', 80, '2026-11-15', 'cat-alimentacao')

    expect((await api.get('/api/dashboard/summary?month=2026-11')).body).toMatchObject({
      balance: -80,
      monthIncome: 0,
      monthExpense: 80,
    })
    expect((await api.get('/api/dashboard/summary?month=2026-01')).body).toMatchObject({
      balance: -80,
      monthIncome: 0,
      monthExpense: 0,
    })
  })

  it('aportes e resgates de metas entram, porque mexem no saldo', async () => {
    const { user, api } = await createTestUser()
    await add(api, 'ENTRADA', 1000, '2026-11-05', 'cat-salario')
    await prisma.transaction.create({
      data: {
        userId: user.id,
        categoryId: 'cat-metas-reserva',
        type: 'SAIDA',
        amount: 300,
        description: 'Aporte: Viagem',
        date: day('2026-11-10'),
      },
    })

    expect((await api.get('/api/dashboard/summary?month=2026-11')).body).toMatchObject({
      balance: 700,
      monthExpense: 300,
    })
  })

  it('reflete na hora uma transação editada ou excluída (RN01.3)', async () => {
    const { api } = await createTestUser()
    const { body } = await add(api, 'SAIDA', 100, '2026-11-15', 'cat-alimentacao')
    await api.put(`/api/transactions/${body.id}`, { ...body, amount: 250 })
    expect((await api.get('/api/dashboard/summary?month=2026-11')).body.balance).toBe(-250)

    await api.delete(`/api/transactions/${body.id}`)
    expect((await api.get('/api/dashboard/summary?month=2026-11')).body.balance).toBe(0)
  })

  it('cada usuário vê só os próprios totais', async () => {
    const ana = await createTestUser()
    const bruno = await createTestUser()
    await add(bruno.api, 'ENTRADA', 9000, '2026-11-05', 'cat-salario')

    expect((await ana.api.get('/api/dashboard/summary?month=2026-11')).body).toMatchObject({
      balance: 0,
      monthIncome: 0,
    })
  })
})

/** Aporte de meta (SAIDA em "Metas/Reserva"), gravado direto no banco como a tela de Metas fará. */
const addGoalTransaction = (userId, amount, date) =>
  prisma.transaction.create({
    data: {
      userId,
      categoryId: 'cat-metas-reserva',
      type: 'SAIDA',
      amount,
      description: 'Aporte: Viagem',
      date: day(date),
    },
  })

describe('evolução (BE10) no banco real', () => {
  it('meses do período com zeros onde não há transações e saldo acumulado desde antes', async () => {
    const { api } = await createTestUser()
    await add(api, 'ENTRADA', 1000, '2026-08-05', 'cat-salario') // antes do período
    await add(api, 'ENTRADA', 5000, '2026-09-05', 'cat-salario')
    await add(api, 'SAIDA', 1500.4, '2026-09-30', 'cat-alimentacao')
    await add(api, 'SAIDA', 200, '2026-11-01', 'cat-lazer')
    await add(api, 'SAIDA', 999, '2026-12-01', 'cat-lazer') // depois do período

    const response = await api.get('/api/dashboard/evolution?from=2026-09&to=2026-11')
    expect(response.status).toBe(200)
    expect(response.body).toEqual([
      { month: '2026-09', income: 5000, expense: 1500.4, balance: 4499.6 },
      { month: '2026-10', income: 0, expense: 0, balance: 4499.6 },
      { month: '2026-11', income: 0, expense: 200, balance: 4299.6 },
    ])
  })

  it('o último mês bate com o saldo do resumo do mesmo mês', async () => {
    const { user, api } = await createTestUser()
    await add(api, 'ENTRADA', 3000, '2026-10-05', 'cat-salario')
    await add(api, 'SAIDA', 80.25, '2026-11-10', 'cat-alimentacao')
    await addGoalTransaction(user.id, 500, '2026-11-12')

    const evolution = (await api.get('/api/dashboard/evolution?from=2026-10&to=2026-11')).body
    const summary = (await api.get('/api/dashboard/summary?month=2026-11')).body
    expect(evolution.at(-1)).toMatchObject({ expense: 580.25, balance: 2419.75 })
    expect(evolution.at(-1).balance).toBe(summary.balance)
  })
})

describe('gastos por categoria (BE10) no banco real', () => {
  it('só despesas do mês, por categoria, sem receitas e sem "Metas/Reserva"', async () => {
    const { user, api } = await createTestUser()
    await add(api, 'ENTRADA', 6200, '2026-11-05', 'cat-salario') // receita: fica fora
    await add(api, 'SAIDA', 300, '2026-11-03', 'cat-alimentacao')
    await add(api, 'SAIDA', 120, '2026-11-17', 'cat-alimentacao')
    await add(api, 'SAIDA', 180, '2026-11-20', 'cat-lazer')
    await add(api, 'SAIDA', 999, '2026-10-20', 'cat-lazer') // outro mês: fica fora
    await addGoalTransaction(user.id, 600, '2026-11-06') // Metas/Reserva: fica fora

    const response = await api.get('/api/dashboard/expenses-by-category?month=2026-11')
    expect(response.status).toBe(200)
    expect(response.body).toEqual([
      {
        categoryId: 'cat-alimentacao',
        name: 'Alimentação',
        color: expect.any(String),
        total: 420,
        percent: 70,
      },
      {
        categoryId: 'cat-lazer',
        name: 'Lazer',
        color: expect.any(String),
        total: 180,
        percent: 30,
      },
    ])
  })

  it('inclui as categorias criadas pelo usuário; mês sem despesas → lista vazia', async () => {
    const { api } = await createTestUser()
    const pets = (
      await api.post('/api/categories', { name: 'Pets', type: 'SAIDA', color: '#ec4899' })
    ).body
    await add(api, 'SAIDA', 90, '2026-11-08', pets.id)

    expect((await api.get('/api/dashboard/expenses-by-category?month=2026-11')).body).toEqual([
      { categoryId: pets.id, name: 'Pets', color: '#ec4899', total: 90, percent: 100 },
    ])
    expect((await api.get('/api/dashboard/expenses-by-category?month=2026-01')).body).toEqual([])
  })
})

describe('últimas transações (BE10) no banco real', () => {
  it('as mais recentes primeiro, de qualquer mês, 5 por padrão, com a categoria', async () => {
    const { api } = await createTestUser()
    const dates = [
      '2026-09-10',
      '2026-11-20',
      '2026-10-01',
      '2026-11-28',
      '2026-08-15',
      '2026-11-02',
    ]
    for (const date of dates) await add(api, 'SAIDA', 10, date, 'cat-lazer')

    const recent = (await api.get('/api/dashboard/recent')).body
    expect(recent.map((t) => t.date)).toEqual([
      '2026-11-28',
      '2026-11-20',
      '2026-11-02',
      '2026-10-01',
      '2026-09-10',
    ])
    expect(recent[0]).toMatchObject({ amount: 10, category: { name: 'Lazer' } })
    expect((await api.get('/api/dashboard/recent?limit=2')).body).toHaveLength(2)
  })

  it('cada usuário vê só as próprias', async () => {
    const ana = await createTestUser()
    const bruno = await createTestUser()
    await add(bruno.api, 'SAIDA', 10, '2026-11-01', 'cat-lazer')

    expect((await ana.api.get('/api/dashboard/recent')).body).toEqual([])
    expect((await ana.api.get('/api/dashboard/evolution?from=2026-11&to=2026-11')).body).toEqual([
      { month: '2026-11', income: 0, expense: 0, balance: 0 },
    ])
    expect((await ana.api.get('/api/dashboard/expenses-by-category?month=2026-11')).body).toEqual(
      [],
    )
  })
})
