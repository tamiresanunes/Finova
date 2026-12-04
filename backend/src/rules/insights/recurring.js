import { normalizeText } from '../format.js'
import { sumMoney } from '../money.js'
import { monthOf } from '../period.js'
import {
  INSIGHT_TYPE,
  MAX_RECURRING,
  RECURRING_MONTHS,
  createInsight,
  money,
  shiftMonth,
} from './shared.js'

/**
 * Tipo "gasto-recorrente": despesas com a mesma descrição (sem diferenciar maiúsculas e acentos)
 * nos 3 últimos meses, contando o escolhido. Mostra as 2 de maior valor mensal.
 */
export function recurringInsights({ month, expenses }) {
  const recentMonths = Array.from({ length: RECURRING_MONTHS }, (_, i) => shiftMonth(month, -i))
  const byDescription = new Map()
  for (const t of expenses.filter((e) => recentMonths.includes(monthOf(e.date)))) {
    const key = normalizeText(t.description.trim())
    const entry = byDescription.get(key) ?? {
      description: t.description,
      months: new Set(),
      amounts: [],
    }
    entry.months.add(monthOf(t.date))
    entry.amounts.push(t.amount)
    byDescription.set(key, entry)
  }
  return [...byDescription.values()]
    .filter((entry) => entry.months.size === RECURRING_MONTHS)
    .map((entry) => ({ ...entry, monthly: sumMoney(entry.amounts) / RECURRING_MONTHS }))
    .sort((a, b) => b.monthly - a.monthly)
    .slice(0, MAX_RECURRING)
    .map((entry) =>
      createInsight(
        INSIGHT_TYPE.RECURRING,
        `${entry.description} todo mês`,
        `${entry.description} aparece todo mês: cerca de ${money(entry.monthly)} por mês.`,
        entry.monthly,
      ),
    )
}
