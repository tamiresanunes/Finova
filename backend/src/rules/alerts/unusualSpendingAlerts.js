import { formatCurrency } from '../format.js'
import { addDays, addMonthsToDate, monthOf } from '../period.js'
import { AVERAGE_MONTHS, LINKS, SEVERITY, UNUSUAL_FACTOR, createAlert } from './shared.js'

/**
 * Regra 8 — Atenção: uma despesa do mês passou do dobro da média das despesas da mesma
 * categoria nos 3 meses anteriores. Sem histórico na categoria, não dispara.
 * "Metas/Reserva" não entra.
 */
export function unusualSpendingAlerts({ transactions, categories, month }) {
  const firstDay = `${month}-01`
  const averageStart = addMonthsToDate(firstDay, -AVERAGE_MONTHS)
  const previousDay = addDays(firstDay, -1)
  const systemIds = new Set(categories.filter((c) => c.isSystem).map((c) => c.id))
  const expenses = transactions.filter((t) => t.type === 'SAIDA' && !systemIds.has(t.categoryId))

  return expenses
    .filter((t) => monthOf(t.date) === month)
    .flatMap((t) => {
      const history = expenses.filter(
        (e) => e.categoryId === t.categoryId && e.date >= averageStart && e.date <= previousDay,
      )
      if (history.length === 0) return []
      const average = history.reduce((sum, e) => sum + e.amount, 0) / history.length
      if (!(t.amount > UNUSUAL_FACTOR * average)) return []
      const name = categories.find((c) => c.id === t.categoryId)?.name ?? 'uma categoria'
      return [
        createAlert({
          rule: 'gasto-fora-padrao',
          itemId: t.id,
          month,
          severity: SEVERITY.WARNING,
          title: `Gasto alto em ${name}`,
          message: `"${t.description}" (${formatCurrency(t.amount)}) é mais que o dobro da sua média de ${formatCurrency(average)}.`,
          link: LINKS.transactions,
        }),
      ]
    })
}
