import { categoriesOf } from '../mocks/db.js'
import { monthOf, today } from '../utils/date.js'
import { calcGoalAccumulated, generateAlerts } from '../utils/finance/index.js'
import { api } from './http.js'
import { mockRequest, selectService } from './request.js'
import { settingsOf } from './settingsService.js'

// Avisos de gasto alto (orçamento, mês no vermelho, gasto fora do padrão) e de metas.
// Contas vencendo e saldo negativo sempre aparecem.
const SPENDING_RULES = [
  'orcamento-estourado',
  'orcamento-perto',
  'mes-vermelho',
  'gasto-fora-padrao',
]
const GOAL_RULES = ['meta-risco']

/** @typedef {import('../utils/finance/alerts.js').Alert} Alert */

const mockAlertService = {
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
      // Preferências de Configurações: quem desligou um tipo de aviso não o recebe
      const settings = settingsOf(data)
      const muted = new Set([
        ...(settings.spendingAlerts ? [] : SPENDING_RULES),
        ...(settings.goalReminders ? [] : GOAL_RULES),
      ])
      return alerts.filter(
        (alert) => !data.dismissedAlerts.includes(alert.key) && !muted.has(alert.rule),
      )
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

// API real (INT04): os alertas são calculados pelo backend, com as mesmas regras
const apiAlertService = {
  list: () => api.get('/alerts'),
  dismiss: (key) => api.post(`/alerts/${encodeURIComponent(key)}/dismiss`),
}

export const alertService = selectService(mockAlertService, apiAlertService)
