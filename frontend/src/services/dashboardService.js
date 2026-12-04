import { categoriesOf } from '../mocks/db.js'
import { today } from '../utils/date.js'
import {
  GOAL_STATUS,
  calcBalance,
  calcBalanceEvolution,
  calcExpensesByCategory,
  calcGoalAccumulated,
  calcGoalStatus,
  calcMonthTotals,
} from '../utils/finance/index.js'
import { api } from './http.js'
import { mockRequest, selectService } from './request.js'

/**
 * Blocos do Dashboard (RF01 a RF06). Com a API, cada bloco tem a sua rota e as somas são feitas
 * pelo banco; no simulado, as mesmas contas são feitas com as funções de `utils/finance`.
 *
 * @typedef {{ month: string, balance: number, monthIncome: number, monthExpense: number }} Summary
 * @typedef {{ month: string, income: number, expense: number, balance: number }} EvolutionItem
 * @typedef {{ categoryId: string, name: string, color: string, total: number, percent: number }} CategoryExpense
 */

const withCategory = (data) => {
  const byId = new Map(categoriesOf(data).map((c) => [c.id, c]))
  return (t) => {
    const category = byId.get(t.categoryId)
    return { ...t, category: category && { name: category.name, color: category.color } }
  }
}

const mockDashboardService = {
  /**
   * GET /dashboard/summary — saldo de todos os meses e receitas e despesas do mês.
   * @param {{ month: string }} params
   * @returns {Promise<Summary>}
   */
  summary({ month }) {
    return mockRequest(({ data }) => {
      const { income, expense } = calcMonthTotals(data.transactions, month)
      return {
        month,
        balance: calcBalance(data.transactions),
        monthIncome: income,
        monthExpense: expense,
      }
    })
  },

  /**
   * GET /dashboard/evolution — um item por mês, com o saldo acumulado.
   * @param {{ from: string, to: string }} params meses "AAAA-MM"
   * @returns {Promise<EvolutionItem[]>}
   */
  evolution({ from, to }) {
    return mockRequest(({ data }) => calcBalanceEvolution(data.transactions, from, to))
  },

  /**
   * GET /dashboard/expenses-by-category — despesas do mês por categoria, sem "Metas/Reserva".
   * @param {{ month: string }} params
   * @returns {Promise<CategoryExpense[]>}
   */
  expensesByCategory({ month }) {
    return mockRequest(({ data }) =>
      calcExpensesByCategory(data.transactions, categoriesOf(data), month),
    )
  },

  /**
   * GET /dashboard/recent — as transações mais recentes, com o nome e a cor da categoria.
   * @param {{ limit: number }} params
   */
  recent({ limit }) {
    return mockRequest(({ data }) =>
      [...data.transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit)
        .map(withCategory(data)),
    )
  },

  /**
   * GET /goals?status=active — metas não concluídas, com acumulado e status (RN06.1, RN06.2).
   * @returns {Promise<import('./goalService.js').Goal[]>} ordenadas pelo prazo
   */
  activeGoals() {
    return mockRequest(({ data }) => {
      const currentDay = today()
      return data.goals
        .map((goal) => {
          const contributions = data.contributions.filter((c) => c.goalId === goal.id)
          const withTotal = { ...goal, accumulated: calcGoalAccumulated(contributions) }
          return { ...withTotal, status: calcGoalStatus(withTotal, currentDay) }
        })
        .filter((goal) => goal.status !== GOAL_STATUS.COMPLETED)
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
    })
  },
}

// API real (INT04)
const apiDashboardService = {
  summary: ({ month }) => api.get('/dashboard/summary', { query: { month } }),
  evolution: ({ from, to }) => api.get('/dashboard/evolution', { query: { from, to } }),
  expensesByCategory: ({ month }) =>
    api.get('/dashboard/expenses-by-category', { query: { month } }),
  recent: ({ limit }) => api.get('/dashboard/recent', { query: { limit } }),
  activeGoals: () => api.get('/goals', { query: { status: 'active' } }),
}

export const dashboardService = selectService(mockDashboardService, apiDashboardService)
