import { monthOf } from '../date.js'
import { percentOf, sumMoney } from './money.js'

/**
 * @typedef {import('../../services/budgetService.js').Budget} Budget
 * @typedef {import('../../services/transactionService.js').Transaction} Transaction
 * @typedef {import('../../services/categoryService.js').Category} Category
 * @typedef {'DENTRO' | 'PROXIMO' | 'ESTOURADO'} BudgetStatus
 */

export const BUDGET_STATUS = { WITHIN: 'DENTRO', NEAR: 'PROXIMO', OVER: 'ESTOURADO' }

/** RN24.2: Dentro (< 80%), Próximo (80% a 100%), Estourado (> 100%). Compara em centavos. */
function statusOf(spent, limit) {
  const spentCents = Math.round(spent * 100)
  const limitCents = Math.round(limit * 100)
  if (spentCents > limitCents) return BUDGET_STATUS.OVER
  if (spentCents * 100 >= limitCents * 80) return BUDGET_STATUS.NEAR
  return BUDGET_STATUS.WITHIN
}

/**
 * RN24.1 a RN24.3: gasto de cada categoria com limite no mês, os totais e as
 * categorias que tiveram gasto sem ter limite. "Metas/Reserva" não entra.
 * @param {Budget[]} budgets
 * @param {Transaction[]} transactions
 * @param {Category[]} categories
 * @param {string} month "AAAA-MM"
 * @returns {{
 *   items: { categoryId: string, limit: number, spent: number, percent: number, status: BudgetStatus }[],
 *   totals: { limit: number, spent: number, remaining: number, percent: number },
 *   unbudgeted: { categoryId: string, spent: number }[],
 * }}  `percent` pode passar de 100; `unbudgeted` vem do maior gasto para o menor
 */
export function calcBudgetUsage(budgets, transactions, categories, month) {
  const systemIds = new Set(categories.filter((c) => c.isSystem).map((c) => c.id))
  const spentBy = new Map()
  for (const t of transactions) {
    if (t.type !== 'SAIDA' || monthOf(t.date) !== month || systemIds.has(t.categoryId)) continue
    spentBy.set(t.categoryId, sumMoney([spentBy.get(t.categoryId) ?? 0, t.amount]))
  }

  const ofMonth = budgets.filter((budget) => budget.month === month)
  const items = ofMonth.map(({ categoryId, limit }) => {
    const spent = spentBy.get(categoryId) ?? 0
    return {
      categoryId,
      limit,
      spent,
      percent: percentOf(spent, limit),
      status: statusOf(spent, limit),
    }
  })

  const limit = sumMoney(items.map((item) => item.limit))
  const spent = sumMoney(items.map((item) => item.spent))
  const budgeted = new Set(ofMonth.map((budget) => budget.categoryId))

  return {
    items,
    totals: {
      limit,
      spent,
      remaining: sumMoney([limit, -spent]),
      percent: percentOf(spent, limit),
    },
    unbudgeted: [...spentBy]
      .filter(([categoryId]) => !budgeted.has(categoryId))
      .map(([categoryId, categorySpent]) => ({ categoryId, spent: categorySpent }))
      .sort((a, b) => b.spent - a.spent),
  }
}
