// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { BUDGET_STATUS, calcBudgetUsage } from './budget.js'

const categories = [
  { id: 'cat-moradia', isSystem: false },
  { id: 'cat-lazer', isSystem: false },
  { id: 'cat-saude', isSystem: false },
  { id: 'cat-metas', isSystem: true },
]

const budget = (categoryId, limit, month = '2026-11') => ({ categoryId, limit, month })
const expense = (categoryId, amount, date = '2026-11-10') => ({
  type: 'SAIDA',
  categoryId,
  amount,
  date,
})

const statusFor = (spent, limit = 100) =>
  calcBudgetUsage(
    [budget('cat-lazer', limit)],
    [expense('cat-lazer', spent)],
    categories,
    '2026-11',
  ).items[0].status

describe('calcBudgetUsage', () => {
  it('calcula gasto, % e status de cada categoria só com despesas do mês', () => {
    const transactions = [
      expense('cat-moradia', 1000),
      expense('cat-moradia', 600),
      expense('cat-moradia', 999, '2026-10-30'),
      { type: 'ENTRADA', categoryId: 'cat-moradia', amount: 5000, date: '2026-11-05' },
    ]
    const { items } = calcBudgetUsage(
      [budget('cat-moradia', 2000)],
      transactions,
      categories,
      '2026-11',
    )
    expect(items).toEqual([
      {
        categoryId: 'cat-moradia',
        limit: 2000,
        spent: 1600,
        percent: 80,
        status: BUDGET_STATUS.NEAR,
      },
    ])
  })

  it('status: Dentro abaixo de 80%, Próximo de 80% a 100%, Estourado acima de 100%', () => {
    expect(statusFor(79.99)).toBe(BUDGET_STATUS.WITHIN)
    expect(statusFor(80)).toBe(BUDGET_STATUS.NEAR)
    expect(statusFor(100)).toBe(BUDGET_STATUS.NEAR)
    expect(statusFor(100.01)).toBe(BUDGET_STATUS.OVER)
  })

  it('não erra o limite exato por arredondamento', () => {
    const usage = calcBudgetUsage(
      [budget('cat-lazer', 0.3)],
      [expense('cat-lazer', 0.1), expense('cat-lazer', 0.2)],
      categories,
      '2026-11',
    )
    expect(usage.items[0]).toMatchObject({ spent: 0.3, status: BUDGET_STATUS.NEAR })
  })

  it('mostra os totais e o quanto ainda pode gastar (negativo se estourou)', () => {
    const { totals } = calcBudgetUsage(
      [budget('cat-moradia', 1000), budget('cat-lazer', 200)],
      [expense('cat-moradia', 900), expense('cat-lazer', 300)],
      categories,
      '2026-11',
    )
    expect(totals).toEqual({ limit: 1200, spent: 1200, remaining: 0, percent: 100 })
  })

  it('lista categorias com gasto e sem limite, mas não Metas/Reserva', () => {
    const { unbudgeted } = calcBudgetUsage(
      [budget('cat-moradia', 1000)],
      [expense('cat-saude', 80), expense('cat-lazer', 150), expense('cat-metas', 600)],
      categories,
      '2026-11',
    )
    expect(unbudgeted).toEqual([
      { categoryId: 'cat-lazer', spent: 150 },
      { categoryId: 'cat-saude', spent: 80 },
    ])
  })

  it('ignora limites de outros meses e funciona sem orçamento', () => {
    const usage = calcBudgetUsage([budget('cat-lazer', 100, '2026-10')], [], categories, '2026-11')
    expect(usage).toEqual({
      items: [],
      totals: { limit: 0, spent: 0, remaining: 0, percent: 0 },
      unbudgeted: [],
    })
  })
})
