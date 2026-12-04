import { categoriesOf, newId } from '../mocks/db.js'
import { sumMoney } from '../utils/finance/money.js'
import { normalizeText } from '../utils/format.js'
import { api } from './http.js'
import { assertValid, mockRequest, notFound, selectService, toMoney } from './request.js'

/**
 * @typedef {import('./categoryService.js').TransactionType} TransactionType
 * @typedef {{
 *   id: string, type: TransactionType, amount: number, description: string,
 *   date: string, categoryId: string, createdAt: string, updatedAt: string
 * }} Transaction  `date` em "AAAA-MM-DD"; `amount` sempre positivo
 * @typedef {{ type: TransactionType, amount: number, description: string, date: string, categoryId: string }} TransactionInput
 * @typedef {{ income: number, expense: number, balance: number }} TransactionTotals
 * @typedef {{
 *   items: Transaction[], total: number, page: number, pageSize: number, totals: TransactionTotals
 * }} TransactionPage  `totals` soma todas as transações do filtro, não só as da página
 */

/** Receitas, despesas e saldo de uma lista de transações. */
function totalsOf(transactions) {
  const sumOf = (type) => sumMoney(transactions.filter((t) => t.type === type).map((t) => t.amount))
  const income = sumOf('ENTRADA')
  const expense = sumOf('SAIDA')
  return { income, expense, balance: sumMoney([income, -expense]) }
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const MAX_PAGE_SIZE = 100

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

const mockTransactionService = {
  /**
   * GET /transactions — filtros, busca, ordenação e paginação (RF10 a RF13).
   * @param {{
   *   from?: string, to?: string, type?: TransactionType, categoryIds?: string[],
   *   minAmount?: number, maxAmount?: number, q?: string,
   *   sortBy?: 'date' | 'amount' | 'category', order?: 'asc' | 'desc',
   *   page?: number, pageSize?: number, signal?: AbortSignal
   * }} [params] padrão: data decrescente, página 1 com 20 itens (máximo 100).
   *   `pageSize: 0` traz todas, para o estado global (até os cálculos irem para a API: INT04 a INT07).
   *   `signal` cancela a chamada à API (o simulado ignora).
   * @returns {Promise<TransactionPage>}
   */
  list(params = {}) {
    const { from, to, type, categoryIds, minAmount, maxAmount, q } = params
    const { sortBy = 'date', order = 'desc', page = 1, pageSize = 20 } = params
    const search = q ? normalizeText(q.trim()) : ''

    return mockRequest(({ data }) => {
      const filtered = data.transactions.filter(
        (t) =>
          (!from || t.date >= from) &&
          (!to || t.date <= to) &&
          (!type || t.type === type) &&
          (!categoryIds?.length || categoryIds.includes(t.categoryId)) &&
          (minAmount == null || t.amount >= minAmount) &&
          (maxAmount == null || t.amount <= maxAmount) &&
          (!search || normalizeText(t.description).includes(search)),
      )
      const items = sortTransactions(filtered, data, sortBy, order)
      const totals = totalsOf(items)
      if (pageSize === 0) {
        return { items, total: items.length, page: 1, pageSize: items.length, totals }
      }

      const size = Math.min(pageSize, MAX_PAGE_SIZE)
      return {
        items: items.slice((page - 1) * size, page * size),
        total: items.length,
        page,
        pageSize: size,
        totals,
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

// API real (INT03): filtros, busca, ordenação e paginação são feitos pelo servidor
const toPage = ({ data, meta }) => ({
  items: data,
  total: meta.total,
  page: meta.page,
  pageSize: meta.pageSize,
  totals: meta.totals,
})

const apiTransactionService = {
  async list({ signal, pageSize = 20, ...filters } = {}) {
    const get = (query) => api.get('/transactions', { query: { ...filters, ...query }, signal })
    if (pageSize !== 0) return toPage(await get({ pageSize }))

    // Todas: busca as páginas de 100 (o máximo da API) até completar o total
    const first = toPage(await get({ page: 1, pageSize: MAX_PAGE_SIZE }))
    const pageCount = Math.ceil(first.total / MAX_PAGE_SIZE)
    const rest = await Promise.all(
      Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
        get({ page: index + 2, pageSize: MAX_PAGE_SIZE }),
      ),
    )
    const items = [first, ...rest.map(toPage)].flatMap((page) => page.items)
    return { ...first, items, page: 1, pageSize: items.length }
  },
  get: (id) => api.get(`/transactions/${id}`),
  create: (input) => api.post('/transactions', input),
  update: (id, input) => api.put(`/transactions/${id}`, input),
  remove: (id) => api.delete(`/transactions/${id}`),
}

export const transactionService = selectService(mockTransactionService, apiTransactionService)
