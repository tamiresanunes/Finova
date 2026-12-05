import { categoriesOf, newId } from '../mocks/db.js'
import { addMonths } from '../utils/date.js'
import { calcBudgetUsage } from '../utils/finance/budget.js'
import { api } from './http.js'
import { assertValid, mockRequest, notFound, selectService, toMoney } from './request.js'

/**
 * @typedef {{ id: string, categoryId: string, month: string, limit: number }} Budget
 *   Limite de uma categoria no mês ("AAAA-MM"), como fica guardado.
 * @typedef {{ id: string, name: string, color: string }} BudgetCategory
 * @typedef {{
 *   month: string,
 *   items: { category: BudgetCategory, limit: number, spent: number, percent: number,
 *     status: 'DENTRO' | 'PROXIMO' | 'ESTOURADO' }[],
 *   totals: { limit: number, spent: number, remaining: number, percent: number },
 *   unbudgeted: { category: BudgetCategory, spent: number }[],
 * }} BudgetUsage  O orçamento do mês como a API devolve: limites com gasto, %, status (RN24.1 a
 *   RN24.3), os totais e as categorias com gasto sem limite. `items` pelo nome da categoria.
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
  return usageOf(data, month)
}

/** O mesmo cálculo da API, com as funções de `utils/finance`. */
function usageOf(data, month) {
  const categories = categoriesOf(data)
  const byId = new Map(categories.map(({ id, name, color }) => [id, { id, name, color }]))
  const { items, totals, unbudgeted } = calcBudgetUsage(
    ofMonth(data, month),
    data.transactions,
    categories,
    month,
  )
  return {
    month,
    items: items
      .map(({ categoryId, ...item }) => ({ category: byId.get(categoryId), ...item }))
      .sort((a, b) => a.category.name.localeCompare(b.category.name, 'pt-BR')),
    totals,
    unbudgeted: unbudgeted.map(({ categoryId, spent }) => ({
      category: byId.get(categoryId),
      spent,
    })),
  }
}

const mockBudgetService = {
  /**
   * GET /budgets?month=AAAA-MM — RF24: limites do mês com o gasto de cada um.
   * @param {string} month
   * @returns {Promise<BudgetUsage>}
   */
  get(month) {
    return mockRequest(({ data }) => {
      assertMonth(month)
      return usageOf(data, month)
    })
  },

  /**
   * PUT /budgets/:month — salva todos os limites do mês de uma vez (cria, atualiza e remove).
   * RN23.1 e RN23.2: limite > 0, só categorias de despesa e uma vez por categoria.
   * @param {string} month
   * @param {{ categoryId: string, limit: number }[]} items
   * @returns {Promise<BudgetUsage>} 400 com os erros por categoria (chave = categoryId)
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
   * @returns {Promise<BudgetUsage>} 404 se o mês anterior não tem orçamento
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

// API real (INT06): o gasto de cada limite é somado pelo servidor
const apiBudgetService = {
  get: (month) => api.get('/budgets', { query: { month } }),
  save: (month, items) => api.put(`/budgets/${month}`, { items }),
  copyPrevious: (month) => api.post(`/budgets/${month}/copy-previous`),
}

export const budgetService = selectService(mockBudgetService, apiBudgetService)
