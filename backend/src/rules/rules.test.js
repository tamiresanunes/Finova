import { describe, expect, it } from 'vitest'
import { sumMoney, toNumber } from './money.js'
import { currentMonth, isValidMonth, monthRange } from './period.js'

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
})
