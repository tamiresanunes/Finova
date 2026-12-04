import * as budgetService from '../services/budgetService.js'
import { validateBudgetItems, validateMonthParam } from '../validators/budgetValidator.js'
import { validateMonthQuery } from '../validators/dashboardValidator.js'

/** GET /api/budgets?month=AAAA-MM → 200 { month, items, totals, unbudgeted } */
export async function show(req, res) {
  const { month } = validateMonthQuery(req.query)
  res.json(await budgetService.getBudgetUsage(req.userId, month))
}

/** PUT /api/budgets/:month com { items: [{ categoryId, limit }] } → 200 (o mesmo do GET) */
export async function save(req, res) {
  const month = validateMonthParam(req.params.month)
  const items = validateBudgetItems(req.body)
  res.json(await budgetService.saveBudget(req.userId, month, items))
}

/** POST /api/budgets/:month/copy-previous → 200 (o mesmo do GET) */
export async function copyPrevious(req, res) {
  const month = validateMonthParam(req.params.month)
  res.json(await budgetService.copyPreviousBudget(req.userId, month))
}
