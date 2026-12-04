// Regras do orçamento mensal, iguais às do frontend (src/utils/finance/budget.js, FE06).
import { percentOf, sumMoney, toNumber } from './money.js'

export const BUDGET_STATUS = { WITHIN: 'DENTRO', NEAR: 'PROXIMO', OVER: 'ESTOURADO' }

/** RN24.2: Dentro (< 80%), Próximo (80% a 100%), Estourado (> 100%). Compara em centavos. */
export function budgetStatus(spent, limit) {
  const spentCents = Math.round(spent * 100)
  const limitCents = Math.round(limit * 100)
  if (spentCents > limitCents) return BUDGET_STATUS.OVER
  if (spentCents * 100 >= limitCents * 80) return BUDGET_STATUS.NEAR
  return BUDGET_STATUS.WITHIN
}

/**
 * RN24.1 a RN24.3: gasto, limite, % e status de cada categoria com limite no mês, os totais e
 * as categorias que tiveram gasto sem ter limite.
 * @param {{ categoryId: string, limit: number|string }[]} budgets limites do mês
 * @param {{ categoryId: string, spent: number|string }[]} spentRows despesas do mês por
 *   categoria, já sem "Metas/Reserva"
 * @param {Map<string, { id: string, name: string, color: string }>} categories
 */
export function buildBudgetUsage(budgets, spentRows, categories) {
  const spentBy = new Map(spentRows.map((row) => [row.categoryId, toNumber(row.spent)]))
  const byName = (a, b) => a.category.name.localeCompare(b.category.name, 'pt-BR')

  const items = budgets
    .map(({ categoryId, limit }) => {
      const value = toNumber(limit)
      const spent = spentBy.get(categoryId) ?? 0
      return {
        category: categories.get(categoryId),
        limit: value,
        spent,
        percent: percentOf(spent, value),
        status: budgetStatus(spent, value),
      }
    })
    .sort(byName)

  const limit = sumMoney(items.map((item) => item.limit))
  const spent = sumMoney(items.map((item) => item.spent))
  const budgeted = new Set(budgets.map((budget) => budget.categoryId))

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
      .map(([categoryId, categorySpent]) => ({
        category: categories.get(categoryId),
        spent: categorySpent,
      }))
      .sort((a, b) => b.spent - a.spent || byName(a, b)),
  }
}
