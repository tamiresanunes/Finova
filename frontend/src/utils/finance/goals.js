import { diffDays } from '../date.js'
import { percentOf, sumMoney } from './money.js'

/**
 * @typedef {import('../../services/goalService.js').Goal} Goal
 * @typedef {import('../../services/goalService.js').Contribution} Contribution
 */

export const GOAL_STATUS = { ON_TRACK: 'EM_DIA', LATE: 'ATRASADA', COMPLETED: 'CONCLUIDA' }

// Decisão 5 do backlog: atrasada se o progresso estiver mais de 10 p.p. abaixo do esperado
const LATE_TOLERANCE = 10

/**
 * RN28.1: soma dos aportes, com os resgates negativos.
 * @param {Contribution[]} contributions aportes de uma meta
 * @returns {number}
 */
export const calcGoalAccumulated = (contributions) => sumMoney(contributions.map((c) => c.amount))

/**
 * RN06.1 e RN15.1: acumulado ÷ alvo, em %, entre 0 e 100.
 * @param {number} accumulated
 * @param {number} targetAmount
 * @returns {number}
 */
export const calcGoalProgress = (accumulated, targetAmount) =>
  Math.min(100, Math.max(0, percentOf(accumulated, targetAmount)))

/**
 * Progresso esperado para a data: tempo decorrido ÷ tempo total da meta, em %.
 * @param {Pick<Goal, 'createdAt' | 'deadline'>} goal
 * @param {string} today "AAAA-MM-DD"
 * @returns {number}
 */
export function calcGoalExpectedProgress({ createdAt, deadline }, today) {
  const start = createdAt.slice(0, 10)
  const totalDays = diffDays(start, deadline)
  if (totalDays <= 0) return 100
  return Math.min(100, Math.max(0, percentOf(diffDays(start, today), totalDays)))
}

/**
 * RN16.1 e RN16.2: Concluída (acumulado ≥ alvo); Atrasada (prazo passou ou progresso
 * mais de 10 p.p. abaixo do esperado); Em dia nos demais casos.
 * @param {Pick<Goal, 'accumulated' | 'targetAmount' | 'createdAt' | 'deadline'>} goal
 * @param {string} today "AAAA-MM-DD"
 * @returns {'EM_DIA' | 'ATRASADA' | 'CONCLUIDA'}
 */
export function calcGoalStatus(goal, today) {
  if (goal.accumulated >= goal.targetAmount) return GOAL_STATUS.COMPLETED
  if (today > goal.deadline) return GOAL_STATUS.LATE

  const progress = calcGoalProgress(goal.accumulated, goal.targetAmount)
  const behind = calcGoalExpectedProgress(goal, today) - progress > LATE_TOLERANCE
  return behind ? GOAL_STATUS.LATE : GOAL_STATUS.ON_TRACK
}

/**
 * Tudo o que a API devolve calculado em cada meta (igual a `describeGoal` do backend).
 * @param {Pick<Goal, 'accumulated' | 'targetAmount' | 'createdAt' | 'deadline'>} goal
 * @param {string} today "AAAA-MM-DD"
 */
export function describeGoal(goal, today) {
  return {
    accumulated: goal.accumulated,
    progressPercent: calcGoalProgress(goal.accumulated, goal.targetAmount),
    remaining: Math.max(0, sumMoney([goal.targetAmount, -goal.accumulated])),
    expectedProgressPercent: calcGoalExpectedProgress(goal, today),
    status: calcGoalStatus(goal, today),
  }
}
