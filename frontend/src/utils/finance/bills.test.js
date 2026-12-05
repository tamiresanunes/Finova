// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { BILL_STATUS, calcBillStatus, describeBill } from './bills.js'

const TODAY = '2026-11-25'

describe('calcBillStatus', () => {
  it('Pendente antes do vencimento e no próprio dia', () => {
    expect(calcBillStatus({ paidAt: null, dueDate: '2026-11-30' }, TODAY)).toBe(BILL_STATUS.PENDING)
    expect(calcBillStatus({ paidAt: null, dueDate: TODAY }, TODAY)).toBe(BILL_STATUS.PENDING)
  })

  it('Vencida a partir do dia seguinte ao vencimento', () => {
    expect(calcBillStatus({ paidAt: null, dueDate: '2026-11-24' }, TODAY)).toBe(BILL_STATUS.OVERDUE)
  })

  it('Paga quando tem pagamento, mesmo se pagou atrasado', () => {
    expect(calcBillStatus({ paidAt: '2026-11-28', dueDate: '2026-11-20' }, TODAY)).toBe(
      BILL_STATUS.PAID,
    )
  })
})

describe('describeBill', () => {
  it('traz o status e os dias até o vencimento, como a API (negativo = já venceu)', () => {
    expect(describeBill({ paidAt: null, dueDate: '2026-11-28' }, TODAY)).toEqual({
      status: BILL_STATUS.PENDING,
      daysUntilDue: 3,
    })
    expect(describeBill({ paidAt: null, dueDate: '2026-11-20' }, TODAY)).toEqual({
      status: BILL_STATUS.OVERDUE,
      daysUntilDue: -5,
    })
  })
})
