import { categoriesOf } from '../mocks/db.js'
import { calcCategoryReport } from '../utils/finance/index.js'
import { mockRequest } from './request.js'

/**
 * @typedef {{ categoryId: string, name: string, color: string, total: number, percent: number, count: number }} CategoryTotal
 * @typedef {{
 *   totals: { income: number, expense: number, result: number },
 *   expenses: CategoryTotal[], incomes: CategoryTotal[]
 * }} CategoryReport
 * @typedef {{
 *   month: string, income: number, expense: number, result: number, savingsRate: number | null,
 *   topCategories: CategoryTotal[], variation: { income: number, expense: number } | null
 * }} MonthComparison
 */

export const reportService = {
  /**
   * GET /reports/categories?from=&to= — RF17 e RF19 (sem os aportes e resgates de metas).
   * @param {{ from: string, to: string }} params datas "AAAA-MM-DD"
   * @returns {Promise<CategoryReport>}
   */
  categories({ from, to }) {
    return mockRequest(({ data }) =>
      calcCategoryReport(data.transactions, categoriesOf(data), from, to),
    )
  },

  /**
   * GET /reports/compare?months= — RF18, de 2 a 6 meses. Os cálculos entram na FE24.
   * @param {string[]} _months meses "AAAA-MM"
   * @returns {Promise<MonthComparison[]>}
   */
  compare(_months) {
    return mockRequest(() => [])
  },
}
