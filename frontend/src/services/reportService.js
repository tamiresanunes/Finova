import { categoriesOf } from '../mocks/db.js'
import { calcCategoryReport, calcMonthComparison } from '../utils/finance/index.js'
import { assertValid, mockRequest } from './request.js'

/**
 * @typedef {{ categoryId: string, name: string, color: string, total: number, percent: number, count: number }} CategoryTotal
 * @typedef {{
 *   totals: { income: number, expense: number, result: number },
 *   expenses: CategoryTotal[], incomes: CategoryTotal[]
 * }} CategoryReport
 * @typedef {ReturnType<typeof import('../utils/finance/reports.js').calcMonthComparison>[number]} MonthComparison
 *   indicadores do mês e a variação em relação ao mês anterior da seleção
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
   * GET /reports/compare?months= — RF18, de 2 a 6 meses, com a variação em relação ao anterior.
   * @param {string[]} months meses "AAAA-MM"
   * @returns {Promise<MonthComparison[]>} 400 se vierem menos de 2 ou mais de 6 meses
   */
  compare(months) {
    return mockRequest(({ data }) => {
      const unique = [...new Set(months)]
      if (unique.length < 2 || unique.length > 6) {
        assertValid({ months: 'Escolha de 2 a 6 meses.' })
      }
      return calcMonthComparison(data.transactions, categoriesOf(data), unique)
    })
  },
}
