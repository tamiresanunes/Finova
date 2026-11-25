import { categoriesOf, newId } from '../mocks/db.js'
import { assertValid, mockRequest, notFound, toMoney } from './request.js'

/**
 * @typedef {import('./categoryService.js').TransactionType} TransactionType
 * @typedef {{
 *   id: string, type: TransactionType, amount: number, description: string,
 *   date: string, categoryId: string, createdAt: string, updatedAt: string
 * }} Transaction  `date` em "AAAA-MM-DD"; `amount` sempre positivo
 * @typedef {{ type: TransactionType, amount: number, description: string, date: string, categoryId: string }} TransactionInput
 * @typedef {{ items: Transaction[], total: number, page: number, pageSize: number }} TransactionPage
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const MAX_PAGE_SIZE = 100

// Busca sem diferenciar maiúsculas e acentos
const normalize = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** RN08.1 a RN08.3. A categoria do sistema só é aceita se a transação já era dela (aporte/resgate). */
function validate(data, input, current) {
  const fields = {}
  const amount = toMoney(input.amount)
  const description = input.description?.trim() ?? ''
  const category = categoriesOf(data).find(({ id }) => id === input.categoryId)

  if (!['ENTRADA', 'SAIDA'].includes(input.type)) fields.type = 'Escolha Entrada ou Saída.'
  if (!(amount > 0)) fields.amount = 'Informe um valor maior que zero.'
  if (!ISO_DATE.test(input.date ?? '')) fields.date = 'Informe a data.'
  if (!description) fields.description = 'Informe a descrição.'

  if (!category) fields.categoryId = 'Escolha a categoria.'
  else if (category.isSystem && current?.categoryId !== category.id) {
    fields.categoryId = 'Aportes e resgates são feitos pela tela de Metas.'
  } else if (!category.isSystem && category.type !== input.type) {
    fields.categoryId = 'Escolha uma categoria do mesmo tipo da transação.'
  }

  assertValid(fields)
  return { type: input.type, amount, description, date: input.date, categoryId: input.categoryId }
}

/** Grava uma transação já validada. Usado também pelos aportes em metas e pelo pagamento de contas. */
export function insertTransaction(data, values) {
  const now = new Date().toISOString()
  const transaction = { id: newId(), ...values, createdAt: now, updatedAt: now }
  data.transactions.push(transaction)
  return transaction
}

function find(data, id) {
  const transaction = data.transactions.find((candidate) => candidate.id === id)
  if (!transaction) throw notFound('Transação')
  return transaction
}

function sortTransactions(items, data, sortBy, order) {
  const categoryName = Object.fromEntries(categoriesOf(data).map(({ id, name }) => [id, name]))
  const compareBy = {
    date: (a, b) => a.date.localeCompare(b.date),
    amount: (a, b) => a.amount - b.amount,
    category: (a, b) =>
      categoryName[a.categoryId].localeCompare(categoryName[b.categoryId], 'pt-BR'),
  }
  const direction = order === 'asc' ? 1 : -1
  return items.sort(
    (a, b) => direction * (compareBy[sortBy](a, b) || a.createdAt.localeCompare(b.createdAt)),
  )
}

export const transactionService = {
  /**
   * GET /transactions — filtros, busca, ordenação e paginação (RF10 a RF13).
   * @param {{
   *   from?: string, to?: string, type?: TransactionType, categoryIds?: string[],
   *   minAmount?: number, maxAmount?: number, q?: string,
   *   sortBy?: 'date' | 'amount' | 'category', order?: 'asc' | 'desc',
   *   page?: number, pageSize?: number
   * }} [params] padrão: data decrescente, página 1 com 20 itens (máximo 100).
   *   `pageSize: 0` traz todas — só no mock, para o estado global (os cálculos vão para a API no INT04).
   * @returns {Promise<TransactionPage>}
   */
  list(params = {}) {
    const { from, to, type, categoryIds, minAmount, maxAmount, q } = params
    const { sortBy = 'date', order = 'desc', page = 1, pageSize = 20 } = params
    const search = q ? normalize(q.trim()) : ''

    return mockRequest(({ data }) => {
      const filtered = data.transactions.filter(
        (t) =>
          (!from || t.date >= from) &&
          (!to || t.date <= to) &&
          (!type || t.type === type) &&
          (!categoryIds?.length || categoryIds.includes(t.categoryId)) &&
          (minAmount == null || t.amount >= minAmount) &&
          (maxAmount == null || t.amount <= maxAmount) &&
          (!search || normalize(t.description).includes(search)),
      )
      const items = sortTransactions(filtered, data, sortBy, order)
      if (pageSize === 0) return { items, total: items.length, page: 1, pageSize: items.length }

      const size = Math.min(pageSize, MAX_PAGE_SIZE)
      return {
        items: items.slice((page - 1) * size, page * size),
        total: items.length,
        page,
        pageSize: size,
      }
    })
  },

  /**
   * GET /transactions/:id
   * @param {string} id
   * @returns {Promise<Transaction>} 404 se não existir
   */
  get(id) {
    return mockRequest(({ data }) => find(data, id))
  },

  /**
   * POST /transactions — RF08.
   * @param {TransactionInput} input
   * @returns {Promise<Transaction>} 400 com os campos inválidos
   */
  create(input) {
    return mockRequest(({ data }) => insertTransaction(data, validate(data, input)))
  },

  /**
   * PUT /transactions/:id — RF09. Se for de um aporte, o aporte acompanha (RN28.4).
   * @param {string} id
   * @param {TransactionInput} input
   * @returns {Promise<Transaction>}
   */
  update(id, input) {
    return mockRequest(({ data }) => {
      const transaction = find(data, id)
      Object.assign(transaction, validate(data, input, transaction), {
        updatedAt: new Date().toISOString(),
      })

      const contribution = data.contributions.find((c) => c.transactionId === id)
      if (contribution) {
        contribution.amount =
          transaction.type === 'SAIDA' ? transaction.amount : -transaction.amount
        contribution.date = transaction.date
      }
      return transaction
    })
  },

  /**
   * DELETE /transactions/:id — RF22. Remove o aporte ligado (RN22.3) e
   * devolve a conta paga com ela para Pendente (RN22.4).
   * @param {string} id
   * @returns {Promise<void>}
   */
  remove(id) {
    return mockRequest(({ data }) => {
      find(data, id)
      data.transactions = data.transactions.filter((t) => t.id !== id)
      data.contributions = data.contributions.filter((c) => c.transactionId !== id)
      for (const bill of data.bills.filter((b) => b.transactionId === id)) {
        bill.paidAt = null
        bill.transactionId = null
      }
    })
  },
}
