import { prisma } from '../lib/prisma.js'
import { sumMoney, toNumber } from '../rules/money.js'
import { monthRange } from '../rules/period.js'

/** Resultado do groupBy por tipo → { income, expense } */
function totalsByType(groups) {
  const sumOf = (type) => toNumber(groups.find((g) => g.type === type)?._sum.amount)
  return { income: sumOf('ENTRADA'), expense: sumOf('SAIDA') }
}

const sumByType = (where) =>
  prisma.transaction.groupBy({ by: ['type'], where, _sum: { amount: true } })

/**
 * GET /dashboard/summary — RF01 e RF02.
 * Saldo = todas as entradas − todas as saídas (RN01.1, RN01.2); receitas e despesas só do mês
 * (RN02.1, RN02.2). Somas feitas no banco, na hora da consulta (RN01.3). Aportes e resgates de
 * metas entram, porque mexem no saldo (mesma regra do frontend).
 * @param {string} userId
 * @param {string} month "AAAA-MM"
 */
export async function getSummary(userId, month) {
  const { from, to } = monthRange(month)
  const [allTime, ofMonth] = await prisma.$transaction([
    sumByType({ userId }),
    sumByType({ userId, date: { gte: from, lte: to } }),
  ])
  const total = totalsByType(allTime)
  const monthTotals = totalsByType(ofMonth)
  return {
    month,
    balance: sumMoney([total.income, -total.expense]),
    monthIncome: monthTotals.income,
    monthExpense: monthTotals.expense,
  }
}
