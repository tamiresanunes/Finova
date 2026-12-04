// Partes comuns dos insights (FE26): tipos, limites e o que vários tipos usam.
import { formatCurrency } from '../format.js'
import { sumMoney } from '../money.js'
import { addMonths, monthOf } from '../period.js'

export const INSIGHT_TYPE = {
  CATEGORY_VARIATION: 'variacao-categoria',
  TOP_EXPENSE: 'maior-gasto',
  SAVINGS_RATE: 'taxa-poupanca',
  MONTH_PROJECTION: 'projecao-mes',
  GOAL_PACE: 'ritmo-meta',
  RECURRING: 'gasto-recorrente',
  POSITIVE: 'reforco-positivo',
}

// RN21.5: uma variação só vira insight se for de pelo menos 15% e de pelo menos R$ 50
export const MIN_VARIATION_PERCENT = 15
export const MIN_VARIATION_AMOUNT = 50
export const MIN_HISTORY_MONTHS = 2
export const HISTORY_MONTHS = 3
export const MIN_EXPENSES_FOR_TOP = 5
export const MIN_DAYS_FOR_PROJECTION = 7
export const RECURRING_MONTHS = 3
export const MAX_RECURRING = 2
export const MAX_INSIGHTS = 5

export const shiftMonth = (month, delta) => addMonths(month, delta)

export const daysInMonth = (month) => {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
}

/** Valores redondos nas mensagens: "R$ 1.235,00". */
export const money = (value) => formatCurrency(Math.round(value))

/** `impact` em reais (sempre positivo): quanto o assunto pesa no bolso, usado para ordenar (RN21.6). */
export const createInsight = (type, title, message, impact) => ({
  type,
  title,
  message,
  impact: Math.abs(impact),
})

/** Soma das despesas por categoria num mês: Map(categoryId → total). */
export function spendingByCategory(expenses, month) {
  const totals = new Map()
  for (const t of expenses.filter((e) => monthOf(e.date) === month)) {
    totals.set(t.categoryId, sumMoney([totals.get(t.categoryId) ?? 0, t.amount]))
  }
  return totals
}

/**
 * O que todos os tipos usam, calculado uma vez. Aportes e resgates de metas ("Metas/Reserva")
 * não são gasto nem renda.
 */
export function buildContext({ transactions, categories, goals }, month, today) {
  const categoryById = new Map(categories.map((c) => [c.id, c]))
  const regular = transactions.filter((t) => !categoryById.get(t.categoryId)?.isSystem)
  const expenses = regular.filter((t) => t.type === 'SAIDA')
  const ofMonth = (list, m) => list.filter((t) => monthOf(t.date) === m)
  const monthExpenses = ofMonth(expenses, month)
  return {
    month,
    today,
    goals,
    regular,
    expenses,
    ofMonth,
    monthExpenses,
    monthIncome: sumMoney(
      ofMonth(regular, month)
        .filter((t) => t.type === 'ENTRADA')
        .map((t) => t.amount),
    ),
    monthExpense: sumMoney(monthExpenses.map((t) => t.amount)),
    isCurrentMonth: month === monthOf(today),
    dayOfMonth: Number(today.slice(8, 10)),
    nameOf: (id) => categoryById.get(id)?.name ?? 'uma categoria',
  }
}
