// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { calcCategoryReport, calcMonthComparison } from './reports.js'

const categories = [
  { id: 'salario', name: 'Salário', color: '#1', type: 'ENTRADA', isSystem: false },
  { id: 'freela', name: 'Freelance', color: '#2', type: 'ENTRADA', isSystem: false },
  { id: 'moradia', name: 'Moradia', color: '#3', type: 'SAIDA', isSystem: false },
  { id: 'lazer', name: 'Lazer', color: '#4', type: 'SAIDA', isSystem: false },
  { id: 'metas', name: 'Metas/Reserva', color: '#5', type: null, isSystem: true },
]
const tx = (date, type, amount, categoryId) => ({ date, type, amount, categoryId })

const transactions = [
  tx('2026-10-05', 'ENTRADA', 5000, 'salario'),
  tx('2026-10-20', 'ENTRADA', 1000, 'freela'),
  tx('2026-10-10', 'SAIDA', 1500, 'moradia'),
  tx('2026-10-12', 'SAIDA', 300, 'lazer'),
  tx('2026-10-28', 'SAIDA', 200, 'lazer'),
  tx('2026-10-06', 'SAIDA', 600, 'metas'),
  tx('2026-09-30', 'SAIDA', 999, 'moradia'),
  tx('2026-11-01', 'ENTRADA', 999, 'salario'),
]

describe('calcCategoryReport', () => {
  const report = calcCategoryReport(transactions, categories, '2026-10-01', '2026-10-31')

  it('considera só o período (datas inclusivas) e calcula receitas, despesas e resultado', () => {
    expect(report.totals).toEqual({ income: 6000, expense: 2000, result: 4000 })
  })

  it('agrupa despesas por categoria com total, % e quantidade, da maior para a menor', () => {
    expect(report.expenses).toEqual([
      { categoryId: 'moradia', name: 'Moradia', color: '#3', total: 1500, count: 1, percent: 75 },
      { categoryId: 'lazer', name: 'Lazer', color: '#4', total: 500, count: 2, percent: 25 },
    ])
  })

  it('faz o mesmo com as receitas', () => {
    expect(report.incomes.map((row) => [row.name, row.total, row.percent])).toEqual([
      ['Salário', 5000, (5000 / 6000) * 100],
      ['Freelance', 1000, (1000 / 6000) * 100],
    ])
  })

  it('deixa de fora os aportes e resgates de metas', () => {
    expect(report.expenses.some((row) => row.categoryId === 'metas')).toBe(false)
  })

  it('período sem transações devolve listas vazias e totais zerados', () => {
    expect(calcCategoryReport(transactions, categories, '2025-01-01', '2025-01-31')).toEqual({
      totals: { income: 0, expense: 0, result: 0 },
      expenses: [],
      incomes: [],
    })
  })
})

describe('calcMonthComparison', () => {
  const data = [
    tx('2026-09-05', 'ENTRADA', 4000, 'salario'),
    tx('2026-09-10', 'SAIDA', 1000, 'moradia'),
    tx('2026-10-05', 'ENTRADA', 5000, 'salario'),
    tx('2026-10-10', 'SAIDA', 1500, 'moradia'),
    tx('2026-10-12', 'SAIDA', 500, 'lazer'),
    tx('2026-10-15', 'SAIDA', 700, 'metas'),
  ]

  it('mostra os mesmos indicadores para cada mês, em ordem, com a variação', () => {
    const [september, october] = calcMonthComparison(data, categories, ['2026-10', '2026-09'])

    expect(september).toMatchObject({
      month: '2026-09',
      income: 4000,
      expense: 1000,
      result: 3000,
      savingsRate: 75,
      variation: null,
    })
    expect(october).toMatchObject({ month: '2026-10', income: 5000, expense: 2000, result: 3000 })
    expect(october.savingsRate).toBe(60)
    expect(october.variation.income).toEqual({ absolute: 1000, percent: 25 })
    expect(october.variation.expense).toEqual({ absolute: 1000, percent: 100 })
    expect(october.variation.result).toEqual({ absolute: 0, percent: 0 })
    expect(october.variation.savingsRate).toBe(-15)
  })

  it('lista até 5 maiores categorias de despesa, sem Metas/Reserva', () => {
    const [, october] = calcMonthComparison(data, categories, ['2026-09', '2026-10'])
    expect(october.topCategories.map((c) => c.name)).toEqual(['Moradia', 'Lazer'])
  })

  it('mês sem dados aparece com zeros e sem taxa de poupança', () => {
    const [, empty] = calcMonthComparison(data, categories, ['2026-10', '2026-12'])
    expect(empty).toMatchObject({
      month: '2026-12',
      income: 0,
      expense: 0,
      result: 0,
      savingsRate: null,
      topCategories: [],
    })
    expect(empty.variation.income).toEqual({ absolute: -5000, percent: -100 })
    expect(empty.variation.savingsRate).toBeNull()
  })

  it('variação percentual fica nula quando o mês anterior é zero', () => {
    const [, october] = calcMonthComparison(data, categories, ['2026-08', '2026-10'])
    expect(october.variation.income).toEqual({ absolute: 5000, percent: null })
  })
})
