import { describe, expect, it } from 'vitest'
import {
  calcCategoryReport,
  calcMonthComparison,
} from '../../../frontend/src/utils/finance/reports.js'
import { buildCategoryReport, buildMonthComparison } from './reports.js'

const categories = [
  { id: 'cat-salario', name: 'Salário', color: '#059669', type: 'ENTRADA', isSystem: false },
  { id: 'cat-freelance', name: 'Freelance', color: '#0284c7', type: 'ENTRADA', isSystem: false },
  { id: 'cat-moradia', name: 'Moradia', color: '#4f46e5', type: 'SAIDA', isSystem: false },
  { id: 'cat-alimentacao', name: 'Alimentação', color: '#f59e0b', type: 'SAIDA', isSystem: false },
  { id: 'cat-lazer', name: 'Lazer', color: '#ec4899', type: 'SAIDA', isSystem: false },
  { id: 'cat-saude', name: 'Saúde', color: '#10b981', type: 'SAIDA', isSystem: false },
  { id: 'cat-transporte', name: 'Transporte', color: '#0ea5e9', type: 'SAIDA', isSystem: false },
  { id: 'cat-educacao', name: 'Educação', color: '#8b5cf6', type: 'SAIDA', isSystem: false },
  { id: 'cat-metas-reserva', name: 'Metas/Reserva', color: '#818cf8', type: null, isSystem: true },
]
const categoryMap = new Map(categories.map((c) => [c.id, c]))

const tx = (type, amount, date, categoryId) => ({ type, amount, date, categoryId })
const transactions = [
  tx('ENTRADA', 6200, '2026-10-05', 'cat-salario'),
  tx('SAIDA', 1800, '2026-10-10', 'cat-moradia'),
  tx('SAIDA', 420.5, '2026-10-03', 'cat-alimentacao'),
  tx('SAIDA', 62, '2026-10-19', 'cat-lazer'),
  tx('ENTRADA', 6200, '2026-11-05', 'cat-salario'),
  tx('ENTRADA', 970, '2026-11-18', 'cat-freelance'),
  tx('SAIDA', 1800, '2026-11-10', 'cat-moradia'),
  tx('SAIDA', 435, '2026-11-03', 'cat-alimentacao'),
  tx('SAIDA', 370, '2026-11-17', 'cat-alimentacao'),
  tx('SAIDA', 180, '2026-11-27', 'cat-lazer'),
  tx('SAIDA', 85.9, '2026-11-14', 'cat-saude'),
  tx('SAIDA', 255, '2026-11-08', 'cat-transporte'),
  tx('SAIDA', 189, '2026-11-07', 'cat-educacao'),
  tx('SAIDA', 600, '2026-11-06', 'cat-metas-reserva'), // aporte: fica fora
  tx('ENTRADA', 200, '2026-11-20', 'cat-metas-reserva'), // resgate: fica fora
]

/** O que o banco devolveria: soma e quantidade por categoria e tipo, sem "Metas/Reserva". */
function sumsLikeTheDatabase(list, withMonth = false) {
  const groups = new Map()
  for (const t of list) {
    if (categoryMap.get(t.categoryId).isSystem) continue
    const month = t.date.slice(0, 7)
    const key = `${withMonth ? month : ''}|${t.categoryId}|${t.type}`
    const group = groups.get(key) ?? {
      month,
      categoryId: t.categoryId,
      type: t.type,
      cents: 0,
      count: 0,
    }
    group.cents += Math.round(t.amount * 100)
    group.count += 1
    groups.set(key, group)
  }
  return [...groups.values()].map(({ cents, ...rest }) => ({
    ...rest,
    total: (cents / 100).toFixed(2), // como o Decimal do banco
  }))
}

describe('relatório por categoria (RF17, RF19)', () => {
  it('mesmo resultado que a função do frontend para os mesmos dados', () => {
    const inPeriod = transactions.filter((t) => t.date >= '2026-11-01' && t.date <= '2026-11-30')
    expect(buildCategoryReport(sumsLikeTheDatabase(inPeriod), categoryMap)).toEqual(
      calcCategoryReport(transactions, categories, '2026-11-01', '2026-11-30'),
    )
  })

  it('totais, % sobre o total do tipo e quantidade; "Metas/Reserva" fora', () => {
    const report = buildCategoryReport(sumsLikeTheDatabase(transactions), categoryMap)
    // Despesas: outubro 2.282,50 + novembro 3.314,90
    expect(report.totals).toEqual({ income: 13370, expense: 5597.4, result: 7772.6 })
    expect(report.incomes.map((r) => [r.name, r.total, r.count])).toEqual([
      ['Salário', 12400, 2],
      ['Freelance', 970, 1],
    ])
    expect(report.expenses[0]).toMatchObject({ name: 'Moradia', total: 3600, count: 2 })
    expect(report.expenses.some((r) => r.categoryId === 'cat-metas-reserva')).toBe(false)
  })

  it('período sem dados: zeros e listas vazias', () => {
    expect(buildCategoryReport([], categoryMap)).toEqual({
      totals: { income: 0, expense: 0, result: 0 },
      expenses: [],
      incomes: [],
    })
  })
})

describe('comparação entre meses (RF18)', () => {
  const months = ['2026-11', '2026-10', '2026-12'] // fora de ordem: a resposta vem em ordem

  it('mesmo resultado que a função do frontend para os mesmos dados', () => {
    expect(
      buildMonthComparison(sumsLikeTheDatabase(transactions, true), months, categoryMap),
    ).toEqual(calcMonthComparison(transactions, categories, months))
  })

  it('indicadores de cada mês, 5 maiores categorias e variação; mês sem dados com zeros', () => {
    const [october, november, december] = buildMonthComparison(
      sumsLikeTheDatabase(transactions, true),
      months,
      categoryMap,
    )
    expect(october).toMatchObject({
      month: '2026-10',
      income: 6200,
      expense: 2282.5,
      variation: null,
    })
    expect(november.topCategories).toHaveLength(5)
    expect(november.topCategories[0]).toMatchObject({ name: 'Moradia', total: 1800 })
    expect(november.variation.income).toEqual({ absolute: 970, percent: expect.closeTo(15.65, 2) })
    expect(december).toMatchObject({
      income: 0,
      expense: 0,
      result: 0,
      savingsRate: null, // sem receitas não há taxa de poupança
      topCategories: [],
    })
    expect(december.variation.savingsRate).toBeNull()
    expect(december.variation.income.percent).toBe(-100)
  })
})
