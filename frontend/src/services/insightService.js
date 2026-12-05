import { categoriesOf } from '../mocks/db.js'
import { monthOf, today } from '../utils/date.js'
import { MAX_INSIGHTS, calcGoalAccumulated, generateInsights } from '../utils/finance/index.js'
import { api } from './http.js'
import { mockRequest, selectService } from './request.js'

/** @typedef {import('../utils/finance/insights.js').Insight} Insight */

const mockInsightService = {
  /**
   * GET /insights?month=&limit= — RF21: os mais relevantes primeiro (no máximo 5).
   * Só aparecem os que os dados do usuário permitem calcular (RN21.2).
   * @param {{ month?: string, limit?: number }} [params] padrão: mês atual
   * @returns {Promise<Insight[]>}
   */
  list({ month, limit = MAX_INSIGHTS } = {}) {
    return mockRequest(({ data }) => {
      const currentDay = today()
      const goals = data.goals.map((goal) => ({
        ...goal,
        accumulated: calcGoalAccumulated(data.contributions.filter((c) => c.goalId === goal.id)),
      }))
      return generateInsights(
        { transactions: data.transactions, categories: categoriesOf(data), goals },
        month ?? monthOf(currentDay),
        currentDay,
        Math.min(limit, MAX_INSIGHTS),
      )
    })
  },
}

// API real (INT07): só lê os dados (RN21.3)
const apiInsightService = {
  list: ({ month, limit = MAX_INSIGHTS } = {}) => api.get('/insights', { query: { month, limit } }),
}

export const insightService = selectService(mockInsightService, apiInsightService)
