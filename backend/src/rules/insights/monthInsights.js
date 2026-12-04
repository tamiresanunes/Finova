import { formatPercent } from '../format.js'
import { sumMoney } from '../money.js'
import {
  INSIGHT_TYPE,
  MIN_DAYS_FOR_PROJECTION,
  MIN_EXPENSES_FOR_TOP,
  createInsight,
  daysInMonth,
  money,
  shiftMonth,
  spendingByCategory,
} from './shared.js'

/** Tipo "maior-gasto": a categoria que mais pesou nas despesas do mês (com 5 despesas ou mais). */
export function topExpenseInsights(ctx) {
  const { monthExpenses, expenses, month, monthExpense, nameOf } = ctx
  if (monthExpenses.length < MIN_EXPENSES_FOR_TOP) return []
  const [topId, topTotal] = [...spendingByCategory(expenses, month)].sort((a, b) => b[1] - a[1])[0]
  return [
    createInsight(
      INSIGHT_TYPE.TOP_EXPENSE,
      `${nameOf(topId)} é o maior gasto`,
      `${nameOf(topId)} representa ${formatPercent((topTotal / monthExpense) * 100)} das suas despesas do mês (${money(topTotal)}).`,
      topTotal,
    ),
  ]
}

/** Tipo "taxa-poupanca": quanto da renda do mês sobrou, comparado com o mês anterior (com receita). */
export function savingsRateInsights(ctx) {
  const { monthIncome, monthExpense, month, regular, expenses, ofMonth } = ctx
  if (!(monthIncome > 0)) return []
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
  return [
    createInsight(
      INSIGHT_TYPE.SAVINGS_RATE,
      rate >= 0 ? 'Taxa de poupança' : 'Gastos acima da renda',
      rate >= 0
        ? `Você guardou ${formatPercent(rate)} da sua renda neste mês${comparison}.`
        : `Você gastou ${formatPercent(-rate)} a mais do que ganhou neste mês${comparison}.`,
      saved,
    ),
  ]
}

/** Tipo "projecao-mes": quanto vai gastar até o fim do mês no ritmo atual (só o mês atual, do 7º dia). */
export function monthProjectionInsights(ctx) {
  const { isCurrentMonth, dayOfMonth, monthExpense, month } = ctx
  if (!(isCurrentMonth && dayOfMonth >= MIN_DAYS_FOR_PROJECTION && monthExpense > 0)) return []
  const projected = (monthExpense / dayOfMonth) * daysInMonth(month)
  return [
    createInsight(
      INSIGHT_TYPE.MONTH_PROJECTION,
      'Projeção do mês',
      `No ritmo atual, você gastará ${money(projected)} até o fim do mês (já foram ${money(monthExpense)}).`,
      projected - monthExpense,
    ),
  ]
}
