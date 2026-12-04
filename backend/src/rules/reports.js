// Regras dos relatórios, iguais às do frontend (src/utils/finance/reports.js). Aqui elas recebem
// as somas já feitas pelo banco por categoria e tipo, e não as transações uma a uma.
import { percentOf, sumMoney, toNumber } from './money.js'

/**
 * @typedef {{ categoryId: string, type: 'ENTRADA' | 'SAIDA', total: number|string, count: number }} CategorySum
 *   soma e quantidade de transações de uma categoria no período, sem "Metas/Reserva"
 */

/** Linhas de um tipo, da maior para a menor, com o % sobre o total do mesmo tipo. */
function rowsOf(sums, categories) {
  const rows = sums.map(({ categoryId, total, count }) => {
    const category = categories.get(categoryId)
    return {
      categoryId,
      name: category?.name ?? 'Sem categoria',
      color: category?.color ?? null,
      total: toNumber(total),
      count: Number(count),
    }
  })
  const grandTotal = sumMoney(rows.map((row) => row.total))
  return rows
    .map((row) => ({ ...row, percent: percentOf(row.total, grandTotal) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'pt-BR'))
}

/**
 * RF17 e RF19: receitas e despesas por categoria no período.
 * @param {CategorySum[]} sums
 * @param {Map<string, { name: string, color: string }>} categories
 * @returns {{
 *   totals: { income: number, expense: number, result: number },
 *   expenses: object[], incomes: object[],
 * }} listas da maior para a menor, com total, % e quantidade por categoria
 */
export function buildCategoryReport(sums, categories) {
  const expenses = rowsOf(
    sums.filter((s) => s.type === 'SAIDA'),
    categories,
  )
  const incomes = rowsOf(
    sums.filter((s) => s.type === 'ENTRADA'),
    categories,
  )
  const income = sumMoney(incomes.map((row) => row.total))
  const expense = sumMoney(expenses.map((row) => row.total))
  return { totals: { income, expense, result: sumMoney([income, -expense]) }, expenses, incomes }
}

/** Variação absoluta e percentual (null quando o valor anterior é zero). */
const variation = (current, previous) => ({
  absolute: sumMoney([current, -previous]),
  percent: previous !== 0 ? ((current - previous) / Math.abs(previous)) * 100 : null,
})

/**
 * RF18: os mesmos indicadores para cada mês (RN18.1), em ordem cronológica, com a variação em
 * relação ao mês anterior da seleção. Mês sem dados aparece com zeros.
 * `savingsRate` = resultado ÷ receitas, em % (null sem receitas); a variação dela é em pontos
 * percentuais.
 * @param {(CategorySum & { month: string })[]} sums somas por mês, categoria e tipo
 * @param {string[]} months "AAAA-MM"
 * @param {Map<string, { name: string, color: string }>} categories
 */
export function buildMonthComparison(sums, months, categories) {
  const rows = [...new Set(months)].sort().map((month) => {
    const { totals, expenses } = buildCategoryReport(
      sums.filter((s) => s.month === month),
      categories,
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
