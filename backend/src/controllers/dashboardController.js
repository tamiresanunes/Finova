import * as dashboardService from '../services/dashboardService.js'
import {
  validateEvolutionQuery,
  validateMonthQuery,
  validateRecentQuery,
} from '../validators/dashboardValidator.js'

/** GET /api/dashboard/summary?month=AAAA-MM → 200 { month, balance, monthIncome, monthExpense } */
export async function summary(req, res) {
  const { month } = validateMonthQuery(req.query)
  res.json(await dashboardService.getSummary(req.userId, month))
}

/** GET /api/dashboard/evolution?from=AAAA-MM&to=AAAA-MM → 200 [{ month, income, expense, balance }] */
export async function evolution(req, res) {
  res.json(await dashboardService.getEvolution(req.userId, validateEvolutionQuery(req.query)))
}

/** GET /api/dashboard/expenses-by-category?month=AAAA-MM → 200 [{ categoryId, name, color, total, percent }] */
export async function expensesByCategory(req, res) {
  const { month } = validateMonthQuery(req.query)
  res.json(await dashboardService.getExpensesByCategory(req.userId, month))
}

/** GET /api/dashboard/recent?limit=5 → 200 [transações com a categoria] */
export async function recent(req, res) {
  const { limit } = validateRecentQuery(req.query)
  res.json(await dashboardService.getRecentTransactions(req.userId, limit))
}
