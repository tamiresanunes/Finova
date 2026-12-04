import { categoriesOf, newId } from '../mocks/db.js'
import { api } from './http.js'
import { ApiError, assertValid, mockRequest, notFound, selectService } from './request.js'

/**
 * @typedef {'ENTRADA' | 'SAIDA'} TransactionType
 * @typedef {{
 *   id: string, name: string, type: TransactionType | null, color: string,
 *   isDefault: boolean, isSystem: boolean
 * }} Category  `type` é null só na categoria do sistema "Metas/Reserva"
 */

const sameName = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0

function validate(data, input, currentId) {
  const name = input.name?.trim() ?? ''
  const fields = {}
  if (!name) fields.name = 'Informe o nome.'
  if (!['ENTRADA', 'SAIDA'].includes(input.type)) fields.type = 'Escolha Entrada ou Saída.'
  if (!input.color) fields.color = 'Escolha uma cor.'
  const duplicated = categoriesOf(data).some(
    (category) =>
      category.id !== currentId && category.type === input.type && sameName(category.name, name),
  )
  if (name && duplicated) fields.name = 'Já existe uma categoria com esse nome e tipo.'
  assertValid(fields)
  return { name, type: input.type, color: input.color }
}

function findOwn(data, id) {
  const category = categoriesOf(data).find((candidate) => candidate.id === id)
  if (!category) throw notFound('Categoria')
  if (category.isDefault) throw new ApiError(403, 'Categorias padrão não podem ser alteradas.')
  return category
}

const mockCategoryService = {
  /**
   * GET /categories?type= — categorias padrão, do sistema e do usuário, em ordem alfabética.
   * @param {{ type?: TransactionType }} [params] filtra pelo tipo (exclui "Metas/Reserva")
   * @returns {Promise<Category[]>}
   */
  list({ type } = {}) {
    return mockRequest(({ data }) =>
      categoriesOf(data)
        .filter((category) => !type || category.type === type)
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    )
  },

  /**
   * POST /categories
   * @param {{ name: string, type: TransactionType, color: string }} input
   * @returns {Promise<Category>} 400 se faltar campo ou o nome já existir no tipo
   */
  create(input) {
    return mockRequest(({ data }) => {
      const category = { id: newId(), ...validate(data, input), isDefault: false, isSystem: false }
      data.categories.push(category)
      return category
    })
  },

  /**
   * PUT /categories/:id — só categorias criadas pelo usuário.
   * @param {string} id
   * @param {{ name: string, color: string }} input o tipo não muda
   * @returns {Promise<Category>} 403 para categorias padrão
   */
  update(id, input) {
    return mockRequest(({ data }) => {
      const category = findOwn(data, id)
      Object.assign(category, validate(data, { ...input, type: category.type }, id))
      return category
    })
  },

  /**
   * DELETE /categories/:id — só se nenhuma transação, conta ou orçamento usar a categoria.
   * @param {string} id
   * @returns {Promise<void>} 409 com a quantidade de itens que usam a categoria
   */
  remove(id) {
    return mockRequest(({ data }) => {
      findOwn(data, id)
      const inUse = [data.transactions, data.bills, data.budgets]
        .flat()
        .filter((item) => item.categoryId === id).length
      if (inUse > 0) {
        throw new ApiError(
          409,
          `Esta categoria é usada em ${inUse} ${inUse === 1 ? 'item' : 'itens'}.`,
        )
      }
      data.categories = data.categories.filter((category) => category.id !== id)
    })
  },
}

// API real (INT03): mesmos métodos e respostas; 403 (categoria padrão) e 409 (em uso) vêm da API
const apiCategoryService = {
  list: ({ type } = {}) => api.get('/categories', { query: { type } }),
  create: (input) => api.post('/categories', input),
  update: (id, input) => api.put(`/categories/${id}`, input),
  remove: (id) => api.delete(`/categories/${id}`),
}

export const categoryService = selectService(mockCategoryService, apiCategoryService)
