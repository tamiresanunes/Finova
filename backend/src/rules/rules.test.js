import { describe, expect, it } from 'vitest'
import { buildEvolution, buildExpensesByCategory } from './dashboard.js'
import { percentOf, sumMoney, toNumber } from './money.js'
import { addMonths, currentMonth, isValidMonth, monthRange, monthsBetween } from './period.js'

describe('money', () => {
  it('soma sem erro de arredondamento e aceita Decimal em texto', () => {
    expect(sumMoney([0.1, 0.2])).toBe(0.3)
    expect(sumMoney(['150.50', '-99.90', null])).toBe(50.6)
    expect(toNumber(undefined)).toBe(0)
  })
})

describe('period', () => {
  it('aceita só meses válidos em AAAA-MM', () => {
    expect(isValidMonth('2026-12')).toBe(true)
    for (const value of ['2026-13', '2026-1', '26-12', '2026-12-01', '', undefined]) {
      expect(isValidMonth(value)).toBe(false)
    }
  })

  it('o mês atual é o do Brasil, não o do servidor em UTC', () => {
    // 1º de janeiro às 01:00 UTC ainda é 31 de dezembro às 22:00 em São Paulo
    expect(currentMonth(new Date('2027-01-01T01:00:00Z'))).toBe('2026-12')
    expect(currentMonth(new Date('2027-01-01T04:00:00Z'))).toBe('2027-01')
  })

  it('primeiro e último dia do mês, inclusive fevereiro de ano bissexto', () => {
    expect(monthRange('2026-12')).toEqual({
      from: new Date('2026-12-01T00:00:00Z'),
      to: new Date('2026-12-31T00:00:00Z'),
    })
    expect(monthRange('2028-02').to).toEqual(new Date('2028-02-29T00:00:00Z'))
  })

  it('soma meses e lista os meses de um período, virando o ano', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-03', -5)).toBe('2025-10')
    expect(monthsBetween('2026-11', '2027-02')).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ])
    expect(monthsBetween('2026-11', '2026-11')).toEqual(['2026-11'])
  })

  it('percentual sobre o total, 0 quando o total é 0', () => {
    expect(percentOf(25, 200)).toBe(12.5)
    expect(percentOf(10, 0)).toBe(0)
  })
})

describe('buildEvolution (RN03.1, RN03.2)', () => {
  it('meses sem transações aparecem com zeros, e o saldo acumula desde antes do período', () => {
    const sums = [
      { month: '2026-10', type: 'ENTRADA', total: '5000.00' },
      { month: '2026-10', type: 'SAIDA', total: '1500.40' },
      { month: '2026-12', type: 'SAIDA', total: '0.30' },
    ]
    expect(buildEvolution(sums, '2026-10', '2026-12', 100)).toEqual([
      { month: '2026-10', income: 5000, expense: 1500.4, balance: 3599.6 },
      { month: '2026-11', income: 0, expense: 0, balance: 3599.6 },
      { month: '2026-12', income: 0, expense: 0.3, balance: 3599.3 },
    ])
  })
})

describe('buildExpensesByCategory (RN04.1 a RN04.3)', () => {
  it('do maior para o menor, com o percentual sobre o total', () => {
    const categories = new Map([
      ['cat-a', { name: 'Alimentação', color: '#f59e0b' }],
      ['cat-l', { name: 'Lazer', color: '#ec4899' }],
      ['cat-m', { name: 'Moradia', color: '#4f46e5' }],
    ])
    const result = buildExpensesByCategory(
      [
        { categoryId: 'cat-l', total: '50.00' },
        { categoryId: 'cat-m', total: '150.00' },
        { categoryId: 'cat-a', total: '50.00' },
      ],
      categories,
    )
    expect(result.map((r) => [r.name, r.total, r.percent])).toEqual([
      ['Moradia', 150, 60],
      ['Alimentação', 50, 20], // empate: ordem alfabética
      ['Lazer', 50, 20],
    ])
    expect(result[0]).toEqual({
      categoryId: 'cat-m',
      name: 'Moradia',
      color: '#4f46e5',
      total: 150,
      percent: 60,
    })
  })
})
