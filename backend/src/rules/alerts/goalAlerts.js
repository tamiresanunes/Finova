import { formatPercent } from '../format.js'
import {
  GOAL_STATUS,
  calcGoalExpectedProgress,
  calcGoalProgress,
  calcGoalStatus,
} from '../goals.js'
import { diffDays } from '../period.js'
import { GOAL_RISK_DAYS, LINKS, SEVERITY, createAlert } from './shared.js'

/**
 * Regra 7 — Atenção: meta em risco. Atrasada, ou com prazo em até 30 dias e progresso abaixo
 * do esperado. Metas concluídas não entram.
 */
export function goalRiskAlerts({ goals, today, month }) {
  return goals.flatMap((goal) => {
    const status = calcGoalStatus(goal, today)
    if (status === GOAL_STATUS.COMPLETED) return []
    const progress = calcGoalProgress(goal.accumulated, goal.targetAmount)
    const closeToDeadline = diffDays(today, goal.deadline) <= GOAL_RISK_DAYS
    const behind = progress < calcGoalExpectedProgress(goal, today)
    if (!(status === GOAL_STATUS.LATE || (closeToDeadline && behind))) return []
    return [
      createAlert({
        rule: 'meta-risco',
        itemId: goal.id,
        month,
        severity: SEVERITY.WARNING,
        title: `Meta "${goal.name}" em risco`,
        message:
          today > goal.deadline
            ? `O prazo passou com ${formatPercent(progress)} guardado.`
            : `Está com ${formatPercent(progress)} guardado; considere aumentar os aportes.`,
        link: LINKS.goals,
      }),
    ]
  })
}
