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
