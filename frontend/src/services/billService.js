import { categoriesOf, newId } from '../mocks/db.js'
import { addMonths } from '../utils/date.js'
import { ApiError, assertValid, mockRequest, notFound, toMoney } from './request.js'
import { insertTransaction } from './transactionService.js'

/**
 * @typedef {{
 *   id: string, type: 'PAGAR' | 'RECEBER', description: string, amount: number,
 *   dueDate: string, categoryId: string, recurring: boolean,
 *   paidAt: string | null, transactionId: string | null
 * }} Bill  Status (Pendente, Vencida, Paga/Recebida) vem de `calcBillStatus` (utils/finance).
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

function find(data, id) {
  const bill = data.bills.find((candidate) => candidate.id === id)
  if (!bill) throw notFound('Conta')
  return bill
}

export const billService = {
  /**
   * GET /bills?type= — ordenadas pelo vencimento, as mais próximas primeiro (RN27.2).
   * @param {{ type?: 'PAGAR' | 'RECEBER' }} [params]
   * @returns {Promise<Bill[]>}
   */
  list({ type } = {}) {
    return mockRequest(({ data }) =>
      data.bills
        .filter((bill) => !type || bill.type === type)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    )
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
      return bill
    })
  },

  /**
   * PUT /bills/:id
   * @param {string} id
   * @param {BillInput} input
   * @returns {Promise<Bill>}
   */
  update(id, input) {
    return mockRequest(({ data }) => Object.assign(find(data, id), validate(data, input)))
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
        nextBill = {
          ...bill,
          id: newId(),
          dueDate: addMonths(bill.dueDate, 1),
          paidAt: null,
          transactionId: null,
        }
        data.bills.push(nextBill)
      }
      return { bill, transaction, nextBill }
    })
  },
}
