import { addMonths, diffDays, monthOf } from '../date.js'
import { formatCurrency, formatPercent, normalizeText } from '../format.js'
import { calcGoalStatus, GOAL_STATUS } from './goals.js'
import { sumMoney } from './money.js'

/**
 * @typedef {{ type: string, title: string, message: string, impact: number }} Insight
 *   `impact` em reais: quanto o assunto pesa no bolso, usado para ordenar (RN21.6)
 */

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
const MIN_VARIATION_PERCENT = 15
const MIN_VARIATION_AMOUNT = 50
const MIN_HISTORY_MONTHS = 2
const HISTORY_MONTHS = 3
const MIN_EXPENSES_FOR_TOP = 5
const MIN_DAYS_FOR_PROJECTION = 7
const RECURRING_MONTHS = 3
const MAX_RECURRING = 2
export const MAX_INSIGHTS = 5

const shiftMonth = (month, delta) => monthOf(addMonths(`${month}-01`, delta))
const daysInMonth = (month) => {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(year, monthNumber, 0).getDate()
}
const money = (value) => formatCurrency(Math.round(value))

/** Soma das despesas por categoria num mês: Map(categoryId → total). */
function spendingByCategory(expenses, month) {
  const totals = new Map()
  for (const t of expenses.filter((e) => monthOf(e.date) === month)) {
    totals.set(t.categoryId, sumMoney([totals.get(t.categoryId) ?? 0, t.amount]))
  }
  return totals
}

/**
 * RN21.1 a RN21.6: insights gerados a partir das transações e metas, para o mês escolhido.
 * Só aparecem os que os dados permitem calcular; no máximo 5, os de maior impacto primeiro.
 * Função pura: não altera os dados recebidos (RN21.3).
 *
 * @param {{ transactions: object[], categories: object[], goals: object[] }} data
 *   `goals` com `accumulated`
 * @param {string} month "AAAA-MM"
 * @param {string} today "AAAA-MM-DD"
 * @param {number} [limit=5]
 * @returns {Insight[]}
 */
export function generateInsights(
  { transactions, categories, goals },
  month,
  today,
  limit = MAX_INSIGHTS,
) {
  const categoryById = new Map(categories.map((c) => [c.id, c]))
  const nameOf = (id) => categoryById.get(id)?.name ?? 'uma categoria'
  // Aportes e resgates de metas não são gasto nem renda
  const regular = transactions.filter((t) => !categoryById.get(t.categoryId)?.isSystem)
  const expenses = regular.filter((t) => t.type === 'SAIDA')
  const ofMonth = (list, m) => list.filter((t) => monthOf(t.date) === m)
  const insights = []
  const add = (type, title, message, impact) =>
    insights.push({ type, title, message, impact: Math.abs(impact) })

  const monthExpenses = ofMonth(expenses, month)
  const monthIncome = sumMoney(
    ofMonth(regular, month)
      .filter((t) => t.type === 'ENTRADA')
      .map((t) => t.amount),
  )
  const monthExpense = sumMoney(monthExpenses.map((t) => t.amount))

  // ---------- Variação por categoria e reforço positivo (2 meses de histórico) ----------
  const historyMonths = Array.from({ length: HISTORY_MONTHS }, (_, i) =>
    shiftMonth(month, -(i + 1)),
  ).filter((m) => regular.some((t) => monthOf(t.date) === m))
  // No mês atual, compara com a média proporcional aos dias já passados (e só a partir do 7º dia),
  // para o começo do mês não parecer uma grande economia
  const dayOfMonth = Number(today.slice(8, 10))
  const isCurrentMonth = month === monthOf(today)
  const elapsed = isCurrentMonth ? dayOfMonth / daysInMonth(month) : 1
  const enoughDays = !isCurrentMonth || dayOfMonth >= MIN_DAYS_FOR_PROJECTION
  const reference = isCurrentMonth ? 'sua média para esta altura do mês' : 'sua média'
  if (historyMonths.length >= MIN_HISTORY_MONTHS && enoughDays) {
    const current = spendingByCategory(expenses, month)
    const history = historyMonths.map((m) => spendingByCategory(expenses, m))
    const categoryIds = new Set([...current.keys(), ...history.flatMap((h) => [...h.keys()])])

    for (const categoryId of categoryIds) {
      const average =
        (history.reduce((sum, h) => sum + (h.get(categoryId) ?? 0), 0) / history.length) * elapsed
      const spent = current.get(categoryId) ?? 0
      const difference = spent - average
      const percent = average > 0 ? (difference / average) * 100 : null
      const relevant =
        percent !== null &&
        Math.abs(percent) >= MIN_VARIATION_PERCENT &&
        Math.abs(difference) >= MIN_VARIATION_AMOUNT
      if (!relevant) continue

      if (difference > 0) {
        add(
          INSIGHT_TYPE.CATEGORY_VARIATION,
          `Mais gasto em ${nameOf(categoryId)}`,
          `Você gastou ${formatPercent(percent)} a mais em ${nameOf(categoryId)} que ${reference} (${money(spent)} contra ${money(average)}).`,
          difference,
        )
      } else {
        add(
          INSIGHT_TYPE.POSITIVE,
          `Menos gasto em ${nameOf(categoryId)}`,
          `Você reduziu ${nameOf(categoryId)} em ${formatPercent(-percent)} em relação a ${reference}. Economia de ${money(-difference)}.`,
          difference,
        )
      }
    }
  }

  // ---------- Maior gasto (5 despesas no mês) ----------
  if (monthExpenses.length >= MIN_EXPENSES_FOR_TOP) {
    const [topId, topTotal] = [...spendingByCategory(expenses, month)].sort(
      (a, b) => b[1] - a[1],
    )[0]
    add(
      INSIGHT_TYPE.TOP_EXPENSE,
      `${nameOf(topId)} é o maior gasto`,
      `${nameOf(topId)} representa ${formatPercent((topTotal / monthExpense) * 100)} das suas despesas do mês (${money(topTotal)}).`,
      topTotal,
    )
  }

  // ---------- Taxa de poupança (receita no mês) ----------
  if (monthIncome > 0) {
    const saved = monthIncome - monthExpense
    const rate = (saved / monthIncome) * 100
    const previousMonth = shiftMonth(month, -1)
    const previousIncome = sumMoney(
      ofMonth(regular, previousMonth)
        .filter((t) => t.type === 'ENTRADA')
        .map((t) => t.amount),
    )
    const previousExpense = sumMoney(ofMonth(expenses, previousMonth).map((t) => t.amount))
    const comparison =
      previousIncome > 0
        ? ` (${formatPercent(((previousIncome - previousExpense) / previousIncome) * 100)} no mês anterior)`
        : ''
    add(
      INSIGHT_TYPE.SAVINGS_RATE,
      rate >= 0 ? 'Taxa de poupança' : 'Gastos acima da renda',
      rate >= 0
        ? `Você guardou ${formatPercent(rate)} da sua renda neste mês${comparison}.`
        : `Você gastou ${formatPercent(-rate)} a mais do que ganhou neste mês${comparison}.`,
      saved,
    )
  }

  // ---------- Projeção do mês (só o mês atual, com 7 dias já passados) ----------
  if (isCurrentMonth && dayOfMonth >= MIN_DAYS_FOR_PROJECTION && monthExpense > 0) {
    const projected = (monthExpense / dayOfMonth) * daysInMonth(month)
    add(
      INSIGHT_TYPE.MONTH_PROJECTION,
      'Projeção do mês',
      `No ritmo atual, você gastará ${money(projected)} até o fim do mês (já foram ${money(monthExpense)}).`,
      projected - monthExpense,
    )
  }

  // ---------- Ritmo das metas (meta ativa com prazo pela frente) ----------
  for (const goal of goals) {
    const remaining = goal.targetAmount - goal.accumulated
    const daysLeft = diffDays(today, goal.deadline)
    if (remaining <= 0 || daysLeft <= 0 || calcGoalStatus(goal, today) === GOAL_STATUS.COMPLETED)
      continue
    // Meses de calendário até o prazo (20/11 → 20/02 = 3), pelo menos 1
    const [year, monthNumber] = today.split('-').map(Number)
    const [deadlineYear, deadlineMonth] = goal.deadline.split('-').map(Number)
    const monthsLeft = Math.max(1, (deadlineYear - year) * 12 + (deadlineMonth - monthNumber))
    const perMonth = remaining / monthsLeft
    add(
      INSIGHT_TYPE.GOAL_PACE,
      `Ritmo da meta "${goal.name}"`,
      `Para cumprir a meta no prazo, guarde ${money(perMonth)} por mês nos próximos ${monthsLeft} ${monthsLeft === 1 ? 'mês' : 'meses'}.`,
      perMonth,
    )
  }

  // ---------- Gastos que se repetem (mesma descrição em 3 meses seguidos) ----------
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
  ;[...byDescription.values()]
    .filter((entry) => entry.months.size === RECURRING_MONTHS)
    .map((entry) => ({ ...entry, monthly: sumMoney(entry.amounts) / RECURRING_MONTHS }))
    .sort((a, b) => b.monthly - a.monthly)
    .slice(0, MAX_RECURRING)
    .forEach((entry) =>
      add(
        INSIGHT_TYPE.RECURRING,
        `${entry.description} todo mês`,
        `${entry.description} aparece todo mês: cerca de ${money(entry.monthly)} por mês.`,
        entry.monthly,
      ),
    )

  // RN21.6: os mais relevantes primeiro, no máximo 5
  return insights.sort((a, b) => b.impact - a.impact).slice(0, limit)
}
