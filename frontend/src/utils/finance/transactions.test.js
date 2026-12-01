// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  calcBalance,
  calcBalanceEvolution,
  calcExpensesByCategory,
  calcMonthTotals,
} from './transactions.js'

const tx = (type, amount, date, categoryId = 'cat-x') => ({ type, amount, date, categoryId })

const categories = [
  { id: 'cat-salario', name: 'Salário', color: '#1', type: 'ENTRADA', isSystem: false },
  { id: 'cat-moradia', name: 'Moradia', color: '#2', type: 'SAIDA', isSystem: false },
  { id: 'cat-lazer', name: 'Lazer', color: '#3', type: 'SAIDA', isSystem: false },
  { id: 'cat-metas', name: 'Metas/Reserva', color: '#4', type: null, isSystem: true },
]

const transactions = [
  tx('ENTRADA', 5000, '2026-10-05', 'cat-salario'),
  tx('SAIDA', 1500, '2026-10-10', 'cat-moradia'),
  tx('ENTRADA', 5000, '2026-11-05', 'cat-salario'),
  tx('SAIDA', 1500, '2026-11-10', 'cat-moradia'),
  tx('SAIDA', 500, '2026-11-15', 'cat-lazer'),
  tx('SAIDA', 600, '2026-11-06', 'cat-metas'),
]

describe('calcBalance', () => {
  it('soma receitas e subtrai despesas de todos os meses', () => {
    expect(calcBalance(transactions)).toBe(5900)
  })

  it('é 0 sem transações', () => {
    expect(calcBalance([])).toBe(0)
  })

  it('não tem erro de arredondamento', () => {
    expect(calcBalance([tx('ENTRADA', 0.1, '2026-11-01'), tx('ENTRADA', 0.2, '2026-11-01')])).toBe(
      0.3,
    )
  })

  it('pode ficar negativo', () => {
    expect(calcBalance([tx('SAIDA', 80, '2026-11-01')])).toBe(-80)
  })
})

describe('calcMonthTotals', () => {
  it('considera só o mês pedido, com receitas e despesas separadas', () => {
    expect(calcMonthTotals(transactions, '2026-11')).toEqual({
      month: '2026-11',
      income: 5000,
      expense: 2600,
      result: 2400,
    })
  })

  it('com untilDay soma só até esse dia (para comparar o mês em andamento)', () => {
    expect(calcMonthTotals(transactions, '2026-11', { untilDay: 10 })).toMatchObject({
      income: 5000,
      expense: 2100,
    })
    expect(calcMonthTotals(transactions, '2026-11', { untilDay: 4 })).toMatchObject({
      income: 0,
      expense: 0,
    })
  })

  it('devolve zeros para um mês sem transações', () => {
    expect(calcMonthTotals(transactions, '2026-01')).toEqual({
      month: '2026-01',
      income: 0,
      expense: 0,
      result: 0,
    })
  })
})

describe('calcExpensesByCategory', () => {
  it('soma só despesas do mês, sem Metas/Reserva, da maior para a menor', () => {
    const result = calcExpensesByCategory(transactions, categories, '2026-11')
    expect(result).toEqual([
      { categoryId: 'cat-moradia', name: 'Moradia', color: '#2', total: 1500, percent: 75 },
      { categoryId: 'cat-lazer', name: 'Lazer', color: '#3', total: 500, percent: 25 },
    ])
  })

  it('junta várias despesas da mesma categoria', () => {
    const extra = [...transactions, tx('SAIDA', 250, '2026-11-20', 'cat-lazer')]
    const lazer = calcExpensesByCategory(extra, categories, '2026-11').find(
      (item) => item.categoryId === 'cat-lazer',
    )
    expect(lazer.total).toBe(750)
  })

  it('devolve lista vazia sem despesas no mês', () => {
    expect(calcExpensesByCategory(transactions, categories, '2026-12')).toEqual([])
    expect(calcExpensesByCategory([], categories, '2026-11')).toEqual([])
  })
})

describe('calcBalanceEvolution', () => {
  it('mostra o saldo acumulado ao fim de cada mês, contando o que veio antes', () => {
    expect(calcBalanceEvolution(transactions, '2026-11', '2026-12')).toEqual([
      { month: '2026-11', income: 5000, expense: 2600, balance: 5900 },
      { month: '2026-12', income: 0, expense: 0, balance: 5900 },
    ])
  })

  it('atravessa a virada do ano', () => {
    const months = calcBalanceEvolution([], '2026-11', '2027-02').map((item) => item.month)
    expect(months).toEqual(['2026-11', '2026-12', '2027-01', '2027-02'])
  })

  it('devolve lista vazia se o início vem depois do fim', () => {
    expect(calcBalanceEvolution(transactions, '2026-12', '2026-11')).toEqual([])
  })
})
