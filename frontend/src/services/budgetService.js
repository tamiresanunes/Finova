import { categoriesOf, newId } from '../mocks/db.js'
import { addMonths } from '../utils/date.js'
import { assertValid, mockRequest, notFound, toMoney } from './request.js'

/**
 * @typedef {{ id: string, categoryId: string, month: string, limit: number }} Budget
 *   `month` em "AAAA-MM". Gasto, % e status vêm de `calcBudgetUsage` (utils/finance).
 */

const MONTH = /^\d{4}-\d{2}$/

const ofMonth = (data, month) => data.budgets.filter((budget) => budget.month === month)

function assertMonth(month) {
  if (!MONTH.test(month ?? '')) assertValid({ month: 'Informe o mês no formato AAAA-MM.' })
}

function replaceMonth(data, month, items) {
  data.budgets = [
    ...data.budgets.filter((budget) => budget.month !== month),
    ...items.map(({ categoryId, limit }) => ({ id: newId(), categoryId, month, limit })),
  ]
  return ofMonth(data, month)
}

export const budgetService = {
  /**
   * GET /budgets?month=AAAA-MM — limites definidos no mês.
   * @param {string} month
   * @returns {Promise<Budget[]>}
   */
  list(month) {
    return mockRequest(({ data }) => {
      assertMonth(month)
      return ofMonth(data, month)
    })
  },

  /**
   * PUT /budgets/:month — salva todos os limites do mês de uma vez (cria, atualiza e remove).
   * RN23.1 e RN23.2: limite > 0, só categorias de despesa e uma vez por categoria.
   * @param {string} month
   * @param {{ categoryId: string, limit: number }[]} items
   * @returns {Promise<Budget[]>} 400 com os erros por categoria (chave = categoryId)
   */
  save(month, items) {
    return mockRequest(({ data }) => {
      assertMonth(month)
      const expenseIds = new Set(
        categoriesOf(data)
          .filter((category) => category.type === 'SAIDA')
          .map((category) => category.id),
      )
      const fields = {}
      const seen = new Set()
      const normalized = items.map(({ categoryId, limit }) => {
        const value = toMoney(limit)
        if (!expenseIds.has(categoryId)) fields[categoryId] = 'Escolha uma categoria de despesa.'
        else if (seen.has(categoryId))
          fields[categoryId] = 'Esta categoria já tem limite neste mês.'
        else if (!(value > 0)) fields[categoryId] = 'Informe um limite maior que zero.'
        seen.add(categoryId)
        return { categoryId, limit: value }
      })
      assertValid(fields)
      return replaceMonth(data, month, normalized)
    })
  },

  /**
   * POST /budgets/:month/copy-previous — RN23.3. Substitui os limites do mês pelos do anterior.
   * @param {string} month
   * @returns {Promise<Budget[]>} 404 se o mês anterior não tem orçamento
   */
  copyPrevious(month) {
    return mockRequest(({ data }) => {
      assertMonth(month)
      const previous = ofMonth(data, addMonths(`${month}-01`, -1).slice(0, 7))
      if (previous.length === 0) throw notFound('Orçamento do mês anterior')
      return replaceMonth(data, month, previous)
    })
  },
}
