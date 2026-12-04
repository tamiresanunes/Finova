import { BILL_STATUS, calcBillStatus } from '../bills.js'
import { formatCurrency } from '../format.js'
import { diffDays } from '../period.js'
import { BILL_DUE_SOON_DAYS, LINKS, SEVERITY, createAlert, plural } from './shared.js'

const verbOf = (bill) => (bill.type === 'PAGAR' ? 'pagar' : 'receber')

/** Regra 3 — Crítico: conta a pagar ou a receber com o vencimento já passado e sem pagamento. */
export function billOverdueAlerts({ bills, today, month }) {
  return bills
    .filter((bill) => calcBillStatus(bill, today) === BILL_STATUS.OVERDUE)
    .map((bill) =>
      createAlert({
        rule: 'conta-vencida',
        itemId: bill.id,
        month,
        severity: SEVERITY.CRITICAL,
        title: `Conta vencida: ${bill.description}`,
        message: `${formatCurrency(bill.amount)} a ${verbOf(bill)}, vencida há ${plural(-diffDays(today, bill.dueDate), 'dia', 'dias')}.`,
        link: LINKS.bills,
      }),
    )
}

/** Regra 4 — Atenção: conta pendente que vence hoje ou nos próximos 3 dias. */
export function billDueSoonAlerts({ bills, today, month }) {
  return bills
    .filter(
      (bill) =>
        calcBillStatus(bill, today) === BILL_STATUS.PENDING &&
        diffDays(today, bill.dueDate) <= BILL_DUE_SOON_DAYS,
    )
    .map((bill) => {
      const days = diffDays(today, bill.dueDate)
      return createAlert({
        rule: 'conta-vencendo',
        itemId: bill.id,
        month,
        severity: SEVERITY.WARNING,
        title: `${bill.description} vence ${days === 0 ? 'hoje' : `em ${plural(days, 'dia', 'dias')}`}`,
        message: `${formatCurrency(bill.amount)} a ${verbOf(bill)}.`,
        link: LINKS.bills,
      })
    })
}
