import { formatCurrency } from '../format.js'
import { sumMoney } from '../money.js'
import { monthOf } from '../period.js'
import { LINKS, SEVERITY, createAlert } from './shared.js'

const totalsOfMonth = (transactions, month) => {
  const ofMonth = transactions.filter((t) => monthOf(t.date) === month)
  const sumOf = (type) => sumMoney(ofMonth.filter((t) => t.type === type).map((t) => t.amount))
  return { income: sumOf('ENTRADA'), expense: sumOf('SAIDA') }
}

/**
 * Regra 5 — Crítico: o saldo vai ficar negativo, isto é, saldo atual − contas a pagar
 * pendentes do mês < 0. `balance` é o saldo de todas as transações.
 */
export function negativeBalanceAlerts({ balance, bills, month }) {
  const toPay = sumMoney(
    bills
      .filter((b) => b.type === 'PAGAR' && !b.paidAt && monthOf(b.dueDate) === month)
      .map((b) => b.amount),
  )
  if (!(toPay > 0 && balance - toPay < 0)) return []
  return [
    createAlert({
      rule: 'saldo-negativo',
      itemId: 'saldo',
      month,
      severity: SEVERITY.CRITICAL,
      title: 'Seu saldo vai ficar negativo',
      message: `As contas a pagar deste mês somam ${formatCurrency(toPay)}, mais que o saldo de ${formatCurrency(balance)}.`,
      link: LINKS.bills,
    }),
  ]
}

/** Regra 6 — Atenção: no mês, as despesas passaram das receitas. */
export function redMonthAlerts({ transactions, month }) {
  const totals = totalsOfMonth(transactions, month)
  if (!(totals.expense > totals.income)) return []
  return [
    createAlert({
      rule: 'mes-vermelho',
      itemId: 'mes',
      month,
      severity: SEVERITY.WARNING,
      title: 'Mês no vermelho',
      message: `As despesas (${formatCurrency(totals.expense)}) passaram das receitas (${formatCurrency(totals.income)}).`,
      link: LINKS.transactions,
    }),
  ]
}
