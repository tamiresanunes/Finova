import { formatPercent } from '../format.js'
import { monthOf } from '../period.js'
import {
  HISTORY_MONTHS,
  INSIGHT_TYPE,
  MIN_DAYS_FOR_PROJECTION,
  MIN_HISTORY_MONTHS,
  MIN_VARIATION_AMOUNT,
  MIN_VARIATION_PERCENT,
  createInsight,
  daysInMonth,
  money,
  shiftMonth,
  spendingByCategory,
} from './shared.js'

/**
 * Gasto de cada categoria no mês comparado com a média dos meses anteriores (até 3, com pelo
 * menos 2 com transações). No mês atual, a média é proporcional aos dias já passados e só vale
 * a partir do 7º dia, para o começo do mês não parecer uma grande economia.
 * Só as diferenças relevantes (RN21.5: ≥ 15% e ≥ R$ 50).
 */
function relevantChanges(ctx) {
  const { month, regular, expenses, isCurrentMonth, dayOfMonth } = ctx
  const historyMonths = Array.from({ length: HISTORY_MONTHS }, (_, i) =>
    shiftMonth(month, -(i + 1)),
  ).filter((m) => regular.some((t) => monthOf(t.date) === m))
  const enoughDays = !isCurrentMonth || dayOfMonth >= MIN_DAYS_FOR_PROJECTION
  if (historyMonths.length < MIN_HISTORY_MONTHS || !enoughDays) return []

  const elapsed = isCurrentMonth ? dayOfMonth / daysInMonth(month) : 1
  const current = spendingByCategory(expenses, month)
  const history = historyMonths.map((m) => spendingByCategory(expenses, m))
  const categoryIds = new Set([...current.keys(), ...history.flatMap((h) => [...h.keys()])])

  return [...categoryIds].flatMap((categoryId) => {
    const average =
      (history.reduce((sum, h) => sum + (h.get(categoryId) ?? 0), 0) / history.length) * elapsed
    const spent = current.get(categoryId) ?? 0
    const difference = spent - average
    const percent = average > 0 ? (difference / average) * 100 : null
    const relevant =
      percent !== null &&
      Math.abs(percent) >= MIN_VARIATION_PERCENT &&
      Math.abs(difference) >= MIN_VARIATION_AMOUNT
    return relevant ? [{ categoryId, average, spent, difference, percent }] : []
  })
}

const referenceOf = (ctx) =>
  ctx.isCurrentMonth ? 'sua média para esta altura do mês' : 'sua média'

/** Tipo "variacao-categoria": gastou bem mais que a média numa categoria. */
export function categoryVariationInsights(ctx) {
  return relevantChanges(ctx)
    .filter((change) => change.difference > 0)
    .map(({ categoryId, average, spent, difference, percent }) =>
      createInsight(
        INSIGHT_TYPE.CATEGORY_VARIATION,
        `Mais gasto em ${ctx.nameOf(categoryId)}`,
        `Você gastou ${formatPercent(percent)} a mais em ${ctx.nameOf(categoryId)} que ${referenceOf(ctx)} (${money(spent)} contra ${money(average)}).`,
        difference,
      ),
    )
}

/** Tipo "reforco-positivo": gastou bem menos que a média numa categoria. */
export function positiveInsights(ctx) {
  return relevantChanges(ctx)
    .filter((change) => change.difference < 0)
    .map(({ categoryId, difference, percent }) =>
      createInsight(
        INSIGHT_TYPE.POSITIVE,
        `Menos gasto em ${ctx.nameOf(categoryId)}`,
        `Você reduziu ${ctx.nameOf(categoryId)} em ${formatPercent(-percent)} em relação a ${referenceOf(ctx)}. Economia de ${money(-difference)}.`,
        difference,
      ),
    )
}
