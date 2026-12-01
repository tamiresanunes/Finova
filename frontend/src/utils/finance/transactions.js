import { addMonths, monthOf } from '../date.js'
import { percentOf, sumMoney } from './money.js'

/**
 * @typedef {import('../../services/transactionService.js').Transaction} Transaction
 * @typedef {import('../../services/categoryService.js').Category} Category
 */

const signed = (t) => (t.type === 'ENTRADA' ? t.amount : -t.amount)
const amountsOf = (transactions, type) =>
  transactions.filter((t) => t.type === type).map((t) => t.amount)

/**
 * RN01.1 e RN01.2: saldo = receitas − despesas, com todas as transações recebidas.
 * @param {Transaction[]} transactions
 * @returns {number}
 */
export const calcBalance = (transactions) => sumMoney(transactions.map(signed))

/**
 * RN02.1 e RN02.2: receitas e despesas só do mês, separadas.
 * Aportes e resgates de metas entram, porque mexem no saldo.
 * @param {Transaction[]} transactions
 * @param {string} month "AAAA-MM"
 * @param {{ untilDay?: number }} [options] `untilDay` soma só até esse dia do mês
 * @returns {{ month: string, income: number, expense: number, result: number }}
 */
export function calcMonthTotals(transactions, month, { untilDay = 31 } = {}) {
  const ofMonth = transactions.filter(
    (t) => monthOf(t.date) === month && Number(t.date.slice(8, 10)) <= untilDay,
  )
  const income = sumMoney(amountsOf(ofMonth, 'ENTRADA'))
  const expense = sumMoney(amountsOf(ofMonth, 'SAIDA'))
  return { month, income, expense, result: sumMoney([income, -expense]) }
}

/**
 * RN04.1 a RN04.3: soma das despesas do mês por categoria, sem "Metas/Reserva".
 * @param {Transaction[]} transactions
 * @param {Category[]} categories
 * @param {string} month "AAAA-MM"
 * @returns {{ categoryId: string, name: string, color: string, total: number, percent: number }[]}
 *   da maior para a menor; `percent` sobre o total dessas despesas
 */
export function calcExpensesByCategory(transactions, categories, month) {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const amountsBy = new Map()

  for (const t of transactions) {
    const category = byId.get(t.categoryId)
    if (t.type !== 'SAIDA' || monthOf(t.date) !== month || !category || category.isSystem) continue
    amountsBy.set(t.categoryId, [...(amountsBy.get(t.categoryId) ?? []), t.amount])
  }

  const totals = [...amountsBy].map(([categoryId, amounts]) => ({
    categoryId,
    total: sumMoney(amounts),
  }))
  const grandTotal = sumMoney(totals.map(({ total }) => total))

  return totals
    .map(({ categoryId, total }) => {
      const { name, color } = byId.get(categoryId)
      return { categoryId, name, color, total, percent: percentOf(total, grandTotal) }
    })
    .sort((a, b) => b.total - a.total)
}

/**
 * RN03.1: evolução mês a mês. O saldo é o acumulado ao fim de cada mês,
 * contando também tudo o que veio antes do período.
 * @param {Transaction[]} transactions
 * @param {string} fromMonth "AAAA-MM"
 * @param {string} toMonth "AAAA-MM"
 * @returns {{ month: string, income: number, expense: number, balance: number }[]}
 */
export function calcBalanceEvolution(transactions, fromMonth, toMonth) {
  const result = []
  let balance = calcBalance(transactions.filter((t) => monthOf(t.date) < fromMonth))

  for (let month = fromMonth; month <= toMonth; month = monthOf(addMonths(`${month}-01`, 1))) {
    const { income, expense } = calcMonthTotals(transactions, month)
    balance = sumMoney([balance, income, -expense])
    result.push({ month, income, expense, balance })
  }
  return result
}
