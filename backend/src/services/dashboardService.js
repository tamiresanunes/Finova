import { prisma } from '../lib/prisma.js'
import { buildEvolution, buildExpensesByCategory } from '../rules/dashboard.js'
import { sumMoney, toNumber } from '../rules/money.js'
import { monthRange } from '../rules/period.js'
import { toTransactionDto } from './transactionService.js'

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

/**
 * GET /dashboard/evolution — RF03. Receitas, despesas e saldo acumulado de cada mês do período.
 * O banco soma por mês e tipo; os meses vazios e o saldo acumulado vêm de rules/dashboard.js.
 * @param {string} userId
 * @param {{ from: string, to: string }} period meses "AAAA-MM"
 */
export async function getEvolution(userId, { from, to }) {
  const start = monthRange(from).from
  const end = monthRange(to).to
  const [before, monthlySums] = await prisma.$transaction([
    sumByType({ userId, date: { lt: start } }),
    prisma.$queryRaw`
      SELECT to_char("date", 'YYYY-MM') AS "month", "type"::text AS "type", SUM("amount") AS "total"
      FROM "Transaction"
      WHERE "userId" = ${userId} AND "date" >= ${start} AND "date" <= ${end}
      GROUP BY 1, 2`,
  ])
  const opening = totalsByType(before)
  return buildEvolution(monthlySums, from, to, sumMoney([opening.income, -opening.expense]))
}

/**
 * GET /dashboard/expenses-by-category — RF04. Só despesas do mês, por categoria,
 * sem "Metas/Reserva" (RN04.1 a RN04.3), do maior total para o menor.
 * @param {string} userId
 * @param {string} month "AAAA-MM"
 */
export async function getExpensesByCategory(userId, month) {
  const { from, to } = monthRange(month)
  const groups = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: {
      userId,
      type: 'SAIDA',
      date: { gte: from, lte: to },
      category: { isSystem: false },
    },
    _sum: { amount: true },
  })
  if (groups.length === 0) return []

  const categories = await prisma.category.findMany({
    where: { id: { in: groups.map((g) => g.categoryId) } },
    select: { id: true, name: true, color: true },
  })
  return buildExpensesByCategory(
    groups.map((g) => ({ categoryId: g.categoryId, total: g._sum.amount })),
    new Map(categories.map((c) => [c.id, c])),
  )
}

/**
 * GET /dashboard/recent — RF05. As transações mais recentes, de qualquer mês (RN05.1, RN05.2),
 * no mesmo formato da listagem, com o nome e a cor da categoria.
 * @param {string} userId
 * @param {number} limit
 */
export async function getRecentTransactions(userId, limit) {
  const transactions = await prisma.transaction.findMany({
    where: { userId },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
    take: limit,
    include: { category: { select: { name: true, color: true } } },
  })
  return transactions.map((t) => ({ ...toTransactionDto(t), category: t.category }))
}
