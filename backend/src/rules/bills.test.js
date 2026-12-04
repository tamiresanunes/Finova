import { describe, expect, it } from 'vitest'
import { BILL_STATUS, calcBillStatus, daysUntilDue, nextDueDate } from './bills.js'

describe('status da conta (RN26.2)', () => {
  it('Paga se tem pagamento, mesmo vencida', () => {
    expect(calcBillStatus({ paidAt: '2026-11-20', dueDate: '2026-11-10' }, '2026-12-01')).toBe(
      BILL_STATUS.PAID,
    )
  })

  it('vencer hoje ainda é Pendente; ontem, Vencida', () => {
    expect(calcBillStatus({ paidAt: null, dueDate: '2026-12-01' }, '2026-12-01')).toBe(
      BILL_STATUS.PENDING,
    )
    expect(calcBillStatus({ paidAt: null, dueDate: '2026-11-30' }, '2026-12-01')).toBe(
      BILL_STATUS.OVERDUE,
    )
  })

  it('dias até o vencimento: 0 hoje, negativo se já venceu', () => {
    expect(daysUntilDue('2026-12-04', '2026-12-01')).toBe(3)
    expect(daysUntilDue('2026-12-01', '2026-12-01')).toBe(0)
    expect(daysUntilDue('2026-11-28', '2026-12-01')).toBe(-3)
  })
})

describe('próximo vencimento da conta recorrente (RN25.3)', () => {
  it('mesmo dia no mês seguinte, virando o ano', () => {
    expect(nextDueDate('2026-11-10')).toBe('2026-12-10')
    expect(nextDueDate('2026-12-15')).toBe('2027-01-15')
  })

  it('dia 31 vira o último dia de meses mais curtos, inclusive fevereiro bissexto', () => {
    expect(nextDueDate('2027-01-31')).toBe('2027-02-28')
    expect(nextDueDate('2028-01-31')).toBe('2028-02-29')
    expect(nextDueDate('2026-10-31')).toBe('2026-11-30')
    expect(nextDueDate('2026-12-31')).toBe('2027-01-31')
  })
})
