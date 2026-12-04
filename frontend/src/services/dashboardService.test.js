import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeSession } from '../auth/session.js'
import { loadDb } from '../mocks/db.js'
import { DEMO_USER } from '../mocks/seed.js'
import { monthOf, today } from '../utils/date.js'
import { calcBalance, calcMonthTotals } from '../utils/finance/index.js'
import { dashboardService, goalService, transactionService } from './index.js'
import { mockToken } from './request.js'

const demoData = () => loadDb().userData[DEMO_USER.id]

describe('dashboardService no simulado (mesmas regras da API)', () => {
  beforeEach(() => writeSession({ user: { id: DEMO_USER.id }, token: mockToken(DEMO_USER.id) }))

  it('resumo: saldo de todos os meses e totais só do mês', async () => {
    const month = monthOf(today())
    const { transactions } = demoData()
    const { income, expense } = calcMonthTotals(transactions, month)
    await expect(dashboardService.summary({ month })).resolves.toEqual({
      month,
      balance: calcBalance(transactions),
      monthIncome: income,
      monthExpense: expense,
    })
  })

  it('recentes: as mais novas primeiro, no limite pedido, com nome e cor da categoria', async () => {
    const recent = await dashboardService.recent({ limit: 5 })
    expect(recent).toHaveLength(5)
    const dates = recent.map((t) => t.date)
    expect(dates).toEqual([...dates].sort().reverse())
    expect(recent[0].category).toEqual({ name: expect.any(String), color: expect.any(String) })
  })

  it('metas ativas: sem as concluídas, com acumulado e status, pelo prazo', async () => {
    const all = await goalService.list()
    const active = await dashboardService.activeGoals()
    expect(active.every((goal) => goal.status !== 'CONCLUIDA')).toBe(true)
    expect(active.length).toBeLessThanOrEqual(all.length)
    expect(active.map((goal) => goal.deadline)).toEqual(active.map((g) => g.deadline).sort())

    // Uma meta que chega ao alvo sai da lista
    const target = active[0]
    await goalService.addContribution(target.id, {
      kind: 'APORTE',
      amount: target.targetAmount - target.accumulated,
      date: today(),
      source: 'MANUAL',
    })
    const after = await dashboardService.activeGoals()
    expect(after.map((goal) => goal.id)).not.toContain(target.id)
  })

  it('gastos por categoria e evolução seguem as transações do usuário', async () => {
    const month = monthOf(today())
    await transactionService.create({
      type: 'SAIDA',
      amount: 1234,
      description: 'Gasto novo',
      date: today(),
      categoryId: 'cat-lazer',
    })
    const expenses = await dashboardService.expensesByCategory({ month })
    expect(expenses.find((item) => item.categoryId === 'cat-lazer').total).toBeGreaterThanOrEqual(
      1234,
    )
    expect(expenses.some((item) => item.name === 'Metas/Reserva')).toBe(false)

    const evolution = await dashboardService.evolution({ from: month, to: month })
    expect(evolution).toEqual([expect.objectContaining({ month })])
  })
})

describe('dashboardService e alertService com a API', () => {
  let services
  let fetchMock
  beforeEach(async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    vi.resetModules()
    services = await import('./index.js')
    fetchMock = vi.fn(async () => new Response('[]', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    writeSession({ user: { id: 'u1' }, token: 'jwt' })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  const lastUrl = () => {
    const url = new URL(fetchMock.mock.calls.at(-1)[0])
    return `${url.pathname.replace(/^.*\/api/, '')}${url.search}`
  }

  it('cada bloco usa a sua rota', async () => {
    const { dashboardService: dashboard } = services
    await dashboard.summary({ month: '2026-11' })
    expect(lastUrl()).toBe('/dashboard/summary?month=2026-11')
    await dashboard.evolution({ from: '2026-06', to: '2026-11' })
    expect(lastUrl()).toBe('/dashboard/evolution?from=2026-06&to=2026-11')
    await dashboard.expensesByCategory({ month: '2026-11' })
    expect(lastUrl()).toBe('/dashboard/expenses-by-category?month=2026-11')
    await dashboard.recent({ limit: 5 })
    expect(lastUrl()).toBe('/dashboard/recent?limit=5')
    await dashboard.activeGoals()
    expect(lastUrl()).toBe('/goals?status=active')
  })

  it('alertas: lista e "Dispensar" com POST /alerts/:key/dismiss', async () => {
    await services.alertService.list()
    expect(lastUrl()).toBe('/alerts')

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    await services.alertService.dismiss('conta-vencida:b1:2026-11')
    expect(lastUrl()).toBe('/alerts/conta-vencida%3Ab1%3A2026-11/dismiss')
    expect(fetchMock.mock.calls.at(-1)[1].method).toBe('POST')
  })
})
