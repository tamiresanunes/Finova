import { prisma } from '../lib/prisma.js'
import { generateInsights } from '../rules/insights/index.js'
import { HISTORY_MONTHS } from '../rules/insights/shared.js'
import { toNumber } from '../rules/money.js'
import { addMonths, monthRange, today } from '../rules/period.js'
import { accumulatedByGoal } from './goalService.js'

const iso = (date) => date.toISOString().slice(0, 10)

/**
 * GET /insights?month=&limit= — RF21: insights do mês, os mais relevantes primeiro.
 * Só lê dados; nenhuma escrita no banco (RN21.3). Carrega o mês escolhido e os 3 anteriores,
 * que é o que os tipos usam (média por categoria, mês anterior e gastos que se repetem).
 */
export async function getInsights(userId, { month, limit }) {
  const from = monthRange(addMonths(month, -HISTORY_MONTHS)).from
  const to = monthRange(month).to

  const [transactions, categories, goals] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId, date: { gte: from, lte: to } },
      select: { type: true, amount: true, description: true, date: true, categoryId: true },
    }),
    prisma.category.findMany({
      where: { OR: [{ userId: null }, { userId }] },
      select: { id: true, name: true, isSystem: true },
    }),
    prisma.goal.findMany({
      where: { userId },
      orderBy: [{ deadline: 'asc' }, { createdAt: 'asc' }],
    }),
  ])
  const accumulated = await accumulatedByGoal(goals.map((g) => g.id))

  return generateInsights(
    {
      transactions: transactions.map((t) => ({
        ...t,
        amount: toNumber(t.amount),
        date: iso(t.date),
      })),
      categories,
      goals: goals.map((g) => ({
        id: g.id,
        name: g.name,
        targetAmount: toNumber(g.targetAmount),
        deadline: iso(g.deadline),
        createdAt: iso(g.createdAt),
        accumulated: accumulated.get(g.id) ?? 0,
      })),
    },
    month,
    today(),
    limit,
  )
}
