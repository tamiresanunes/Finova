import { findOwned } from '../lib/ownership.js'
import { prisma } from '../lib/prisma.js'
import { GOAL_STATUS, describeGoal } from '../rules/goals.js'
import { toNumber } from '../rules/money.js'
import { today } from '../rules/period.js'
import { toDateOnly } from './transactionService.js'

const toIsoDate = (date) => date.toISOString().slice(0, 10)

/**
 * Formato da API: a meta com o acumulado, o progresso, quanto falta, o progresso esperado
 * para hoje e o status, todos calculados na hora (rules/goals.js).
 */
function toGoalDto(goal, accumulated, currentDay) {
  const base = {
    id: goal.id,
    name: goal.name,
    targetAmount: toNumber(goal.targetAmount),
    deadline: toIsoDate(goal.deadline),
    createdAt: goal.createdAt,
  }
  return {
    ...base,
    ...describeGoal({ ...base, accumulated, createdAt: toIsoDate(goal.createdAt) }, currentDay),
  }
}

/** RN28.1: acumulado de cada meta = soma dos aportes, com os resgates negativos (soma no banco). */
export async function accumulatedByGoal(goalIds) {
  if (goalIds.length === 0) return new Map()
  const sums = await prisma.goalContribution.groupBy({
    by: ['goalId'],
    where: { goalId: { in: goalIds } },
    _sum: { amount: true },
  })
  return new Map(sums.map((row) => [row.goalId, toNumber(row._sum.amount)]))
}

async function describe(goal) {
  const accumulated = (await accumulatedByGoal([goal.id])).get(goal.id) ?? 0
  return toGoalDto(goal, accumulated, today())
}

export const findGoal = (userId, id) => findOwned(prisma.goal, id, userId, 'Meta não encontrada.')

const MATCHES = {
  all: () => true,
  completed: (goal) => goal.status === GOAL_STATUS.COMPLETED,
  active: (goal) => goal.status !== GOAL_STATUS.COMPLETED, // RN06.2: o dashboard pede só estas
}

/** GET /goals?status= — RF15 e RF16, ordenadas pelo prazo. */
export async function listGoals(userId, { status }) {
  const goals = await prisma.goal.findMany({
    where: { userId },
    orderBy: [{ deadline: 'asc' }, { createdAt: 'asc' }],
  })
  const accumulated = await accumulatedByGoal(goals.map((goal) => goal.id))
  const currentDay = today()
  return goals
    .map((goal) => toGoalDto(goal, accumulated.get(goal.id) ?? 0, currentDay))
    .filter(MATCHES[status])
}

/** GET /goals/:id */
export async function getGoal(userId, id) {
  return describe(await findGoal(userId, id))
}

/** POST /goals — RF14. O `initialAmount` vira um aporte manual de hoje, na mesma operação. */
export async function createGoal(userId, { initialAmount, deadline, ...data }) {
  const goal = await prisma.goal.create({
    data: {
      ...data,
      deadline: toDateOnly(deadline),
      userId,
      ...(initialAmount > 0 && {
        contributions: {
          create: { amount: initialAmount, date: toDateOnly(today()), source: 'MANUAL' },
        },
      }),
    },
  })
  return describe(goal)
}

/** PUT /goals/:id — nome, valor alvo e prazo. */
export async function updateGoal(userId, id, { deadline, ...data }) {
  await findGoal(userId, id)
  const goal = await prisma.goal.update({
    where: { id },
    data: { ...data, deadline: toDateOnly(deadline) },
  })
  return describe(goal)
}

/**
 * DELETE /goals/:id — apaga a meta e os aportes; as transações dos aportes continuam no
 * extrato, porque foram movimentações reais (decisão 7). O banco faz isso pela relação.
 */
export async function deleteGoal(userId, id) {
  await findGoal(userId, id)
  await prisma.goal.delete({ where: { id } })
}
