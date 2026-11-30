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

const lastDayOf = (month) => {
  const [year, monthNumber] = month.split('-').map(Number)
  return `${month}-${String(new Date(year, monthNumber, 0).getDate()).padStart(2, '0')}`
}

/** Variação absoluta e percentual (null quando o valor anterior é zero). */
const variation = (current, previous) => ({
  absolute: sumMoney([current, -previous]),
  percent: previous !== 0 ? ((current - previous) / Math.abs(previous)) * 100 : null,
})

/**
 * RF18: os mesmos indicadores para cada mês (RN18.1), em ordem cronológica, com a variação
 * em relação ao mês anterior da seleção. Mês sem dados aparece com zeros.
 *
 * @param {object[]} transactions
 * @param {object[]} categories
 * @param {string[]} months "AAAA-MM"
 * @returns {{
 *   month: string, income: number, expense: number, result: number,
 *   savingsRate: number | null, topCategories: CategoryTotal[],
 *   variation: null | {
 *     income: { absolute: number, percent: number | null },
 *     expense: { absolute: number, percent: number | null },
 *     result: { absolute: number, percent: number | null },
 *     savingsRate: number | null,
 *   },
 * }[]}  `savingsRate` = resultado ÷ receitas, em % (null sem receitas);
 *   a variação da taxa de poupança é em pontos percentuais
 */
export function calcMonthComparison(transactions, categories, months) {
  const sorted = [...new Set(months)].sort()
  const rows = sorted.map((month) => {
    const { totals, expenses } = calcCategoryReport(
      transactions,
      categories,
      `${month}-01`,
      lastDayOf(month),
    )
    return {
      month,
      income: totals.income,
      expense: totals.expense,
      result: totals.result,
      savingsRate: totals.income > 0 ? (totals.result / totals.income) * 100 : null,
      topCategories: expenses.slice(0, 5),
    }
  })

  return rows.map((row, index) => {
    const previous = rows[index - 1]
    if (!previous) return { ...row, variation: null }
    return {
      ...row,
      variation: {
        income: variation(row.income, previous.income),
        expense: variation(row.expense, previous.expense),
        result: variation(row.result, previous.result),
        savingsRate:
          row.savingsRate === null || previous.savingsRate === null
            ? null
            : row.savingsRate - previous.savingsRate,
      },
    }
  })
}
