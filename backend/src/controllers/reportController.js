import * as reportService from '../services/reportService.js'
import { validateCompareMonths, validateReportPeriod } from '../validators/reportValidator.js'

/** GET /api/reports/categories?from=&to= → 200 { from, to, totals, expenses, incomes } */
export async function categories(req, res) {
  res.json(await reportService.getCategoryReport(req.userId, validateReportPeriod(req.query)))
}

/** GET /api/reports/compare?months= → 200 [indicadores de cada mês] */
export async function compare(req, res) {
  res.json(await reportService.compareMonths(req.userId, validateCompareMonths(req.query)))
}
