import * as dashboardService from '../services/dashboardService.js'
import { validateMonthQuery } from '../validators/dashboardValidator.js'

/** GET /api/dashboard/summary?month=AAAA-MM → 200 { month, balance, monthIncome, monthExpense } */
export async function summary(req, res) {
  const { month } = validateMonthQuery(req.query)
  res.json(await dashboardService.getSummary(req.userId, month))
}
