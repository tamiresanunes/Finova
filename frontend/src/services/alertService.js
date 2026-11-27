import { categoriesOf } from '../mocks/db.js'
import { monthOf, today } from '../utils/date.js'
import { calcGoalAccumulated, generateAlerts } from '../utils/finance/index.js'
import { mockRequest } from './request.js'

/** @typedef {import('../utils/finance/alerts.js').Alert} Alert */

export const alertService = {
  /**
   * GET /alerts — alertas ativos (RN07.4), críticos primeiro, sem os dispensados (RN07.5).
   * @returns {Promise<Alert[]>}
   */
  list() {
    return mockRequest(({ data }) => {
      const currentDay = today()
      const goals = data.goals.map((goal) => ({
        ...goal,
        accumulated: calcGoalAccumulated(data.contributions.filter((c) => c.goalId === goal.id)),
      }))
      const alerts = generateAlerts(
        {
          transactions: data.transactions,
          categories: categoriesOf(data),
          budgets: data.budgets.filter((budget) => budget.month === monthOf(currentDay)),
          bills: data.bills,
          goals,
        },
        currentDay,
      )
      return alerts.filter((alert) => !data.dismissedAlerts.includes(alert.key))
    })
  },

  /**
   * POST /alerts/:key/dismiss — o alerta não volta enquanto a chave for a mesma.
   * A chave inclui o mês, então no mês seguinte ele pode aparecer de novo.
   * @param {string} key
   * @returns {Promise<void>}
   */
  dismiss(key) {
    return mockRequest(({ data }) => {
      if (!data.dismissedAlerts.includes(key)) data.dismissedAlerts.push(key)
    })
  },
}
