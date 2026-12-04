import { describe, expect, it } from 'vitest'
import { BUDGET_STATUS, budgetStatus, buildBudgetUsage } from './budget.js'

describe('status do orçamento (RN24.2) nos limites', () => {
  it('79,99% Dentro; 80% e 100% Próximo; 100,01% Estourado', () => {
    expect(budgetStatus(79.99, 100)).toBe(BUDGET_STATUS.WITHIN)
    expect(budgetStatus(80, 100)).toBe(BUDGET_STATUS.NEAR)
    expect(budgetStatus(100, 100)).toBe(BUDGET_STATUS.NEAR)
    expect(budgetStatus(100.01, 100)).toBe(BUDGET_STATUS.OVER)
  })

  it('compara em centavos, sem erro de ponto flutuante', () => {
    // 0,1 + 0,7 = 0,7999999999999999 em ponto flutuante; em centavos é 80, exatamente 80% de 1,00
    expect(budgetStatus(0.1 + 0.7, 1)).toBe(BUDGET_STATUS.NEAR)
    expect(budgetStatus(0, 500)).toBe(BUDGET_STATUS.WITHIN)
  })
})

describe('buildBudgetUsage (RN24.1 a RN24.3)', () => {
  const categories = new Map(
    [
      ['cat-a', 'Alimentação'],
      ['cat-l', 'Lazer'],
      ['cat-t', 'Transporte'],
      ['cat-s', 'Saúde'],
    ].map(([id, name]) => [id, { id, name, color: '#000000' }]),
  )

  it('itens com gasto, %, status e totais; gasto sem limite fica em unbudgeted', () => {
    const usage = buildBudgetUsage(
      [
        { categoryId: 'cat-l', limit: '300.00' },
        { categoryId: 'cat-a', limit: '1500.00' },
      ],
      [
        { categoryId: 'cat-a', spent: '1200.00' },
        { categoryId: 'cat-l', spent: '320.50' },
        { categoryId: 'cat-t', spent: '80.00' },
        { categoryId: 'cat-s', spent: '150.00' },
      ],
      categories,
    )

    expect(usage.items.map((i) => [i.category.name, i.limit, i.spent, i.status])).toEqual([
      ['Alimentação', 1500, 1200, 'PROXIMO'],
      ['Lazer', 300, 320.5, 'ESTOURADO'],
    ])
    expect(usage.items[0].percent).toBe(80)
    expect(usage.totals).toEqual({
      limit: 1800,
      spent: 1520.5,
      remaining: 279.5,
      percent: expect.closeTo(84.47, 2),
    })
    expect(usage.unbudgeted.map((u) => [u.category.name, u.spent])).toEqual([
      ['Saúde', 150],
      ['Transporte', 80],
    ])
  })

  it('mês sem limites: totais zerados e todo gasto em unbudgeted', () => {
    const usage = buildBudgetUsage([], [{ categoryId: 'cat-a', spent: 50 }], categories)
    expect(usage.items).toEqual([])
    expect(usage.totals).toEqual({ limit: 0, spent: 0, remaining: 0, percent: 0 })
    expect(usage.unbudgeted).toHaveLength(1)
  })
})
