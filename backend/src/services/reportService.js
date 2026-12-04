import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { buildCategoryReport, buildMonthComparison } from '../rules/reports.js'
import { toDateOnly } from './transactionService.js'

/** Categorias usadas nas somas → Map id → { name, color } */
async function categoriesOf(sums) {
  const ids = [...new Set(sums.map((s) => s.categoryId))]
  if (ids.length === 0) return new Map()
  const categories = await prisma.category.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, color: true },
  })
  return new Map(categories.map((c) => [c.id, c]))
}

/**
 * GET /reports/categories?from=&to= — RF17 e RF19: receitas e despesas por categoria no
 * período (os dois dias entram). Aportes e resgates de metas ("Metas/Reserva") não entram:
 * são dinheiro guardado, não gasto. Somas e quantidades feitas no banco.
 */
export async function getCategoryReport(userId, { from, to }) {
  const groups = await prisma.transaction.groupBy({
    by: ['categoryId', 'type'],
    where: {
      userId,
      date: { gte: toDateOnly(from), lte: toDateOnly(to) },
      category: { isSystem: false },
    },
    _sum: { amount: true },
    _count: { _all: true },
  })
  const sums = groups.map((g) => ({
    categoryId: g.categoryId,
    type: g.type,
    total: g._sum.amount,
    count: g._count._all,
  }))
  return { from, to, ...buildCategoryReport(sums, await categoriesOf(sums)) }
}

/**
 * GET /reports/compare?months= — RF18: receitas, despesas, resultado, taxa de poupança e as 5
 * maiores categorias de cada mês, com a variação em relação ao mês anterior da seleção.
 * O banco soma por mês, categoria e tipo, só nos meses pedidos.
 */
export async function compareMonths(userId, { months }) {
  const sums = await prisma.$queryRaw`
    SELECT to_char(t."date", 'YYYY-MM') AS "month", t."categoryId", t."type"::text AS "type",
           SUM(t."amount") AS "total", COUNT(*)::int AS "count"
    FROM "Transaction" t
    JOIN "Category" c ON c."id" = t."categoryId"
    WHERE t."userId" = ${userId}
      AND c."isSystem" = false
      AND to_char(t."date", 'YYYY-MM') IN (${Prisma.join(months)})
    GROUP BY 1, 2, 3`
  return buildMonthComparison(sums, months, await categoriesOf(sums))
}
