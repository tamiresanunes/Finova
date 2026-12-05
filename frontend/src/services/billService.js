import { categoriesOf, newId } from '../mocks/db.js'
import { addMonths, today } from '../utils/date.js'
import { BILL_STATUS, describeBill } from '../utils/finance/bills.js'
import { sumMoney } from '../utils/finance/money.js'
import { api } from './http.js'
import { ApiError, assertValid, mockRequest, notFound, selectService, toMoney } from './request.js'
import { insertTransaction } from './transactionService.js'

/**
 * @typedef {{
 *   id: string, type: 'PAGAR' | 'RECEBER', description: string, amount: number,
 *   dueDate: string, categoryId: string, recurring: boolean,
 *   paidAt: string | null, transactionId: string | null,
 *   status: 'PENDENTE' | 'VENCIDA' | 'PAGA', daysUntilDue: number
 * }} Bill  Status (RN26.2) e dias até o vencimento vêm calculados (pela API ou por `describeBill`).
 * @typedef {{
 *   type: 'PAGAR' | 'RECEBER', description: string, amount: number,
 *   dueDate: string, categoryId: string, recurring?: boolean
 * }} BillInput
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const TRANSACTION_TYPE = { PAGAR: 'SAIDA', RECEBER: 'ENTRADA' }

/** RN25.1 e RN25.2. A categoria segue o tipo: A pagar → despesa; A receber → receita. */
function validate(data, input) {
  const description = input.description?.trim() ?? ''
  const amount = toMoney(input.amount)
  const category = categoriesOf(data).find(({ id }) => id === input.categoryId)
  const fields = {}
  if (!TRANSACTION_TYPE[input.type]) fields.type = 'Escolha A pagar ou A receber.'
  if (!description) fields.description = 'Informe a descrição.'
  if (!(amount > 0)) fields.amount = 'Informe um valor maior que zero.'
  if (!ISO_DATE.test(input.dueDate ?? '')) fields.dueDate = 'Informe o vencimento.'
  if (!category) fields.categoryId = 'Escolha a categoria.'
  else if (category.type !== TRANSACTION_TYPE[input.type]) {
    fields.categoryId = 'Escolha uma categoria do mesmo tipo da conta.'
  }
  assertValid(fields)
  return {
    type: input.type,
    description,
    amount,
    dueDate: input.dueDate,
    categoryId: input.categoryId,
    recurring: Boolean(input.recurring),
  }
}

/** A conta no formato da API, com status e dias até o vencimento. */
const toBill = (bill) => ({ ...bill, ...describeBill(bill, today()) })

function find(data, id) {
  const bill = data.bills.find((candidate) => candidate.id === id)
  if (!bill) throw notFound('Conta')
  return bill
}

const mockBillService = {
  /**
   * GET /bills?type= — ordenadas pelo vencimento, as mais próximas primeiro (RN27.2).
   * @param {{ type?: 'PAGAR' | 'RECEBER' }} [params]
   * @returns {Promise<Bill[]>}
   */
  list({ type } = {}) {
    return mockRequest(({ data }) =>
      data.bills
        .filter((bill) => !type || bill.type === type)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .map(toBill),
    )
  },

  /**
   * GET /bills/summary — a pagar e a receber ainda não pagas (vencidas incluídas) e o total vencido.
   * @returns {Promise<{ toPayPending: number, toReceivePending: number, overdue: number }>}
   */
  summary() {
    return mockRequest(({ data }) => {
      const bills = data.bills.map(toBill)
      const total = (predicate) => sumMoney(bills.filter(predicate).map((bill) => bill.amount))
      return {
        toPayPending: total((bill) => bill.type === 'PAGAR' && !bill.paidAt),
        toReceivePending: total((bill) => bill.type === 'RECEBER' && !bill.paidAt),
        overdue: total((bill) => bill.status === BILL_STATUS.OVERDUE),
      }
    })
  },

  /**
   * POST /bills — RF25.
   * @param {BillInput} input
   * @returns {Promise<Bill>}
   */
  create(input) {
    return mockRequest(({ data }) => {
      const bill = { id: newId(), ...validate(data, input), paidAt: null, transactionId: null }
      data.bills.push(bill)
      return toBill(bill)
    })
  },

  /**
   * PUT /bills/:id
   * @param {string} id
   * @param {BillInput} input
   * @returns {Promise<Bill>}
   */
  update(id, input) {
    return mockRequest(({ data }) => toBill(Object.assign(find(data, id), validate(data, input))))
  },

  /**
   * DELETE /bills/:id — a transação do pagamento, se houver, continua existindo.
   * @param {string} id
   * @returns {Promise<void>}
   */
  remove(id) {
    return mockRequest(({ data }) => {
      find(data, id)
      data.bills = data.bills.filter((bill) => bill.id !== id)
    })
  },

  /**
   * POST /bills/:id/pay — RF26. Cria a Saída (A pagar) ou Entrada (A receber), marca a conta como
   * paga e, se for recorrente, cria a do mês seguinte (RN25.3; dia 31 vira o último dia do mês).
   * @param {string} id
   * @param {{ paidAt: string, amount: number }} input
   * @returns {Promise<{ bill: Bill, transaction: object, nextBill: Bill | null }>} 409 se já estava paga
   */
  pay(id, input) {
    return mockRequest(({ data }) => {
      const bill = find(data, id)
      if (bill.paidAt) throw new ApiError(409, 'Esta conta já foi paga.')

      const amount = toMoney(input.amount)
      const fields = {}
      if (!ISO_DATE.test(input.paidAt ?? '')) fields.paidAt = 'Informe a data do pagamento.'
      if (!(amount > 0)) fields.amount = 'Informe um valor maior que zero.'
      assertValid(fields)

      const transaction = insertTransaction(data, {
        type: TRANSACTION_TYPE[bill.type],
        amount,
        description: bill.description,
        date: input.paidAt,
        categoryId: bill.categoryId,
      })
      bill.paidAt = input.paidAt
      bill.transactionId = transaction.id

      let nextBill = null
      if (bill.recurring) {
        const dueDate = addMonths(bill.dueDate, 1)
        // Paga de novo depois de voltar para Pendente: reaproveita a do mês seguinte que já existe
        nextBill =
          data.bills.find(
            (other) =>
              other.recurring &&
              other.dueDate === dueDate &&
              other.type === bill.type &&
              other.categoryId === bill.categoryId &&
              other.description === bill.description,
          ) ?? null
        if (!nextBill) {
          nextBill = { ...bill, id: newId(), dueDate, paidAt: null, transactionId: null }
          data.bills.push(nextBill)
        }
      }
      return { bill: toBill(bill), transaction, nextBill: nextBill && toBill(nextBill) }
    })
  },
}

// API real (INT06): status e totais calculados pelo servidor; pagar cria a transação e, se a
// conta é recorrente, a do mês seguinte, numa única operação
const apiBillService = {
  list: ({ type } = {}) => api.get('/bills', { query: { type } }),
  summary: () => api.get('/bills/summary'),
  create: (input) => api.post('/bills', input),
  update: (id, input) => api.put(`/bills/${id}`, input),
  remove: (id) => api.delete(`/bills/${id}`),
  pay: (id, input) => api.post(`/bills/${id}/pay`, input),
}

export const billService = selectService(mockBillService, apiBillService)
