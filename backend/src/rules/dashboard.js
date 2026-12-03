// Cálculos do Dashboard, com as mesmas regras do frontend (src/utils/finance/transactions.js).
import { percentOf, sumMoney, toNumber } from './money.js'
import { monthsBetween } from './period.js'

/**
 * RN03.1 e RN03.2: evolução mês a mês. Meses sem transações aparecem com zeros, e o saldo é o
 * acumulado ao fim de cada mês, contando também tudo o que veio antes do período.
 * @param {{ month: string, type: 'ENTRADA' | 'SAIDA', total: number|string }[]} monthlySums
 *   somas do banco por mês e tipo, só dentro do período
 * @param {string} from "AAAA-MM"
 * @param {string} to "AAAA-MM"
 * @param {number} openingBalance saldo de tudo o que veio antes de `from`
 * @returns {{ month: string, income: number, expense: number, balance: number }[]}
 */
export function buildEvolution(monthlySums, from, to, openingBalance) {
  const totalOf = (month, type) =>
    toNumber(monthlySums.find((row) => row.month === month && row.type === type)?.total)

  let balance = openingBalance
  return monthsBetween(from, to).map((month) => {
    const income = totalOf(month, 'ENTRADA')
    const expense = totalOf(month, 'SAIDA')
    balance = sumMoney([balance, income, -expense])
    return { month, income, expense, balance }
  })
}

/**
 * RN04.1 a RN04.3: despesas do mês somadas por categoria, do maior para o menor, com o
 * percentual sobre o total dessas despesas. Quem chama já deixa de fora receitas e "Metas/Reserva".
 * @param {{ categoryId: string, total: number|string }[]} totals somas do banco por categoria
 * @param {Map<string, { name: string, color: string }>} categories
 * @returns {{ categoryId: string, name: string, color: string, total: number, percent: number }[]}
 */
export function buildExpensesByCategory(totals, categories) {
  const grandTotal = sumMoney(totals.map((row) => row.total))
  return totals
    .map(({ categoryId, total }) => {
      const { name, color } = categories.get(categoryId)
      const value = toNumber(total)
      return { categoryId, name, color, total: value, percent: percentOf(value, grandTotal) }
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'pt-BR'))
}
