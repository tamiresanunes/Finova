/** @typedef {import('../../services/billService.js').Bill} Bill */

export const BILL_STATUS = { PENDING: 'PENDENTE', OVERDUE: 'VENCIDA', PAID: 'PAGA' }

/**
 * RN26.2: Paga/Recebida se tem pagamento; Vencida se o vencimento já passou;
 * Pendente nos demais casos (vencer hoje ainda é Pendente).
 * @param {Pick<Bill, 'paidAt' | 'dueDate'>} bill
 * @param {string} today "AAAA-MM-DD"
 * @returns {'PENDENTE' | 'VENCIDA' | 'PAGA'}
 */
export function calcBillStatus({ paidAt, dueDate }, today) {
  if (paidAt) return BILL_STATUS.PAID
  return dueDate < today ? BILL_STATUS.OVERDUE : BILL_STATUS.PENDING
}
