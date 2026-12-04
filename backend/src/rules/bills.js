// Regras de contas a pagar e a receber, iguais às do frontend (src/utils/finance/bills.js, FE06).
import { addMonthsToDate, diffDays } from './period.js'

export const BILL_STATUS = { PENDING: 'PENDENTE', OVERDUE: 'VENCIDA', PAID: 'PAGA' }

/** RN26.1: pagar uma conta cria uma Saída; receber, uma Entrada. */
export const TRANSACTION_TYPE_OF_BILL = { PAGAR: 'SAIDA', RECEBER: 'ENTRADA' }

/**
 * RN26.2: Paga/Recebida se tem pagamento; Vencida se o vencimento já passou;
 * Pendente nos demais casos (vencer hoje ainda é Pendente).
 * @param {{ paidAt: string | null, dueDate: string }} bill datas em "AAAA-MM-DD"
 * @param {string} today "AAAA-MM-DD"
 */
export function calcBillStatus({ paidAt, dueDate }, today) {
  if (paidAt) return BILL_STATUS.PAID
  return dueDate < today ? BILL_STATUS.OVERDUE : BILL_STATUS.PENDING
}

/** Dias até o vencimento: 0 = vence hoje; negativo = vencida há tantos dias. */
export const daysUntilDue = (dueDate, today) => diffDays(today, dueDate)

/** RN25.3: vencimento da conta recorrente do mês seguinte (dia 31 vira o último dia do mês). */
export const nextDueDate = (dueDate) => addMonthsToDate(dueDate, 1)
