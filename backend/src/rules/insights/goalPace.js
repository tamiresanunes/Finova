import { GOAL_STATUS, calcGoalStatus } from '../goals.js'
import { diffDays } from '../period.js'
import { INSIGHT_TYPE, createInsight, money } from './shared.js'

/** Tipo "ritmo-meta": quanto guardar por mês para cumprir cada meta ativa com prazo pela frente. */
export function goalPaceInsights({ goals, today }) {
  return goals.flatMap((goal) => {
    const remaining = goal.targetAmount - goal.accumulated
    const daysLeft = diffDays(today, goal.deadline)
    if (remaining <= 0 || daysLeft <= 0 || calcGoalStatus(goal, today) === GOAL_STATUS.COMPLETED) {
      return []
    }
    // Meses de calendário até o prazo (20/11 → 20/02 = 3), pelo menos 1
    const [year, monthNumber] = today.split('-').map(Number)
    const [deadlineYear, deadlineMonth] = goal.deadline.split('-').map(Number)
    const monthsLeft = Math.max(1, (deadlineYear - year) * 12 + (deadlineMonth - monthNumber))
    const perMonth = remaining / monthsLeft
    return [
      createInsight(
        INSIGHT_TYPE.GOAL_PACE,
        `Ritmo da meta "${goal.name}"`,
        `Para cumprir a meta no prazo, guarde ${money(perMonth)} por mês nos próximos ${monthsLeft} ${monthsLeft === 1 ? 'mês' : 'meses'}.`,
        perMonth,
      ),
    ]
  })
}
