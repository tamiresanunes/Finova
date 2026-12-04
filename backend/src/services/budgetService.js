import { AppError } from '../lib/errors.js'
import { prisma } from '../lib/prisma.js'
import { buildBudgetUsage } from '../rules/budget.js'
import { addMonths, monthRange } from '../rules/period.js'

const CATEGORY_FIELDS = { id: true, name: true, color: true }

/** Despesas do mês por categoria, sem "Metas/Reserva" (soma no banco). */
async function spentByCategory(userId, month) {
  const { from, to } = monthRange(month)
  const groups = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: { userId, type: 'SAIDA', date: { gte: from, lte: to }, category: { isSystem: false } },
    _sum: { amount: true },
  })
  return groups.map((g) => ({ categoryId: g.categoryId, spent: g._sum.amount }))
}

/**
 * GET /budgets?month= — RF24: limites do mês com gasto, %, status e totais, e as categorias
 * com gasto sem limite (RN24.1 a RN24.3).
 */
export async function getBudgetUsage(userId, month) {
  const [budgets, spentRows] = await Promise.all([
    prisma.budget.findMany({ where: { userId, month }, select: { categoryId: true, limit: true } }),
    spentByCategory(userId, month),
  ])
  const ids = [...new Set([...budgets, ...spentRows].map((row) => row.categoryId))]
  const categories = await prisma.category.findMany({
    where: { id: { in: ids } },
    select: CATEGORY_FIELDS,
  })
  return {
    month,
    ...buildBudgetUsage(budgets, spentRows, new Map(categories.map((c) => [c.id, c]))),
  }
}

/** Troca todos os limites do mês pelos dados, numa única operação. */
async function replaceMonth(userId, month, items) {
  await prisma.$transaction([
    prisma.budget.deleteMany({ where: { userId, month } }),
    prisma.budget.createMany({
      data: items.map(({ categoryId, limit }) => ({ userId, month, categoryId, limit })),
    }),
  ])
  return getBudgetUsage(userId, month)
}

/**
 * PUT /budgets/:month — RF23: salva todos os limites do mês de uma vez (o que não vier é
 * removido). RN23.1: só categorias de despesa, padrão ou do próprio usuário, sem "Metas/Reserva".
 */
export async function saveBudget(userId, month, items) {
  const ids = items.map((item) => item.categoryId)
  const allowed = await prisma.category.findMany({
    where: {
      id: { in: ids },
      type: 'SAIDA',
      isSystem: false,
      OR: [{ userId: null }, { userId }],
    },
    select: { id: true },
  })
  const allowedIds = new Set(allowed.map((c) => c.id))
  const invalid = ids.filter((id) => !allowedIds.has(id))
  if (invalid.length > 0) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Verifique os campos destacados.',
      invalid.map((field) => ({ field, message: 'Escolha uma categoria de despesa.' })),
    )
  }
  return replaceMonth(userId, month, items)
}

/** POST /budgets/:month/copy-previous — RN23.3: troca os limites do mês pelos do anterior. */
export async function copyPreviousBudget(userId, month) {
  const previous = await prisma.budget.findMany({
    where: { userId, month: addMonths(month, -1) },
    select: { categoryId: true, limit: true },
  })
  if (previous.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'O mês anterior não tem orçamento para copiar.')
  }
  return replaceMonth(userId, month, previous)
}
