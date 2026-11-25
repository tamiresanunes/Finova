// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { addDays, addMonths, diffDays } from './date.js'

describe('datas', () => {
  it('addMonths usa o último dia quando o dia não existe no mês', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15')
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28')
  })

  it('addDays atravessa o fim do mês', () => {
    expect(addDays('2026-11-29', 3)).toBe('2026-12-02')
  })

  it('diffDays conta os dias entre duas datas', () => {
    expect(diffDays('2026-01-01', '2026-04-11')).toBe(100)
    expect(diffDays('2026-11-25', '2026-11-22')).toBe(-3)
    expect(diffDays('2026-11-25', '2026-11-25')).toBe(0)
  })
})
