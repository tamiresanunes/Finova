import { percentOf, sumMoney } from './money.js'

/**
 * @typedef {{
 *   categoryId: string, name: string, color: string,
 *   total: number, percent: number, count: number,
 * }} CategoryTotal
 */

function groupByCategory(transactions, categoryById) {
  const groups = new Map()
  for (const t of transactions) {
    const group = groups.get(t.categoryId) ?? { amounts: [], count: 0 }
    group.amounts.push(t.amount)
    group.count += 1
    groups.set(t.categoryId, group)
  }
  const rows = [...groups].map(([categoryId, { amounts, count }]) => {
    const category = categoryById.get(categoryId)
    return {
      categoryId,
      name: category?.name ?? 'Sem categoria',
      color: category?.color ?? 'var(--color-border-strong)',
      total: sumMoney(amounts),
      count,
    }
  })
  const grandTotal = sumMoney(rows.map((row) => row.total))
  return rows
    .map((row) => ({ ...row, percent: percentOf(row.total, grandTotal) }))
    .sort((a, b) => b.total - a.total)
}

/**
 * RF17 e RF19: receitas e despesas por categoria no período (datas inclusivas).
 * Aportes e resgates de metas ("Metas/Reserva") não entram: são dinheiro guardado, não gasto.
 *
 * @param {object[]} transactions
 * @param {object[]} categories
 * @param {string} from "AAAA-MM-DD"
 * @param {string} to "AAAA-MM-DD"
 * @returns {{
 *   totals: { income: number, expense: number, result: number },
 *   expenses: CategoryTotal[], incomes: CategoryTotal[],
 * }}  listas da maior para a menor; `percent` sobre o total do mesmo tipo
 */
export function calcCategoryReport(transactions, categories, from, to) {
  const categoryById = new Map(categories.map((c) => [c.id, c]))
  const inPeriod = transactions.filter(
    (t) => t.date >= from && t.date <= to && !categoryById.get(t.categoryId)?.isSystem,
  )
  const expenses = groupByCategory(
    inPeriod.filter((t) => t.type === 'SAIDA'),
    categoryById,
  )
  const incomes = groupByCategory(
    inPeriod.filter((t) => t.type === 'ENTRADA'),
    categoryById,
  )
  const income = sumMoney(incomes.map((row) => row.total))
  const expense = sumMoney(expenses.map((row) => row.total))
  return { totals: { income, expense, result: sumMoney([income, -expense]) }, expenses, incomes }
}
