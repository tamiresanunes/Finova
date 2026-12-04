import { AppError } from '../lib/errors.js'
import { BILL_STATUS, TRANSACTION_TYPE_OF_BILL } from '../rules/bills.js'
import { toMoney } from '../rules/money.js'
import { MAX_AMOUNT, isValidDate } from './transactionValidator.js'

const BILL_TYPES = Object.keys(TRANSACTION_TYPE_OF_BILL)
const MAX_DESCRIPTION = 120

const fail = (details, message = 'Verifique os campos destacados.') => {
  throw new AppError(400, 'VALIDATION_ERROR', message, details)
}

function validateAmount(value, details) {
  const amount = toMoney(value)
  if (typeof value === 'boolean' || !(amount > 0)) {
    details.push({ field: 'amount', message: 'Informe um valor maior que zero.' })
  } else if (amount > MAX_AMOUNT) {
    details.push({ field: 'amount', message: 'Valor alto demais.' })
  }
  return amount
}

/**
 * RN25.1 a RN25.3: tipo, descrição, valor > 0, vencimento e categoria obrigatórios; `recurring`
 * (repete todo mês) é opcional. Se a categoria combina com o tipo é conferido no serviço.
 */
export function validateBill(body = {}) {
  const details = []
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const categoryId = typeof body.categoryId === 'string' ? body.categoryId.trim() : ''

  if (!BILL_TYPES.includes(body.type)) {
    details.push({ field: 'type', message: 'Escolha A pagar ou A receber.' })
  }
  if (!description) details.push({ field: 'description', message: 'Informe a descrição.' })
  else if (description.length > MAX_DESCRIPTION) {
    details.push({ field: 'description', message: `Use no máximo ${MAX_DESCRIPTION} caracteres.` })
  }
  const amount = validateAmount(body.amount, details)
  if (!isValidDate(body.dueDate))
    details.push({ field: 'dueDate', message: 'Informe o vencimento.' })
  if (!categoryId) details.push({ field: 'categoryId', message: 'Escolha a categoria.' })
  if (body.recurring !== undefined && typeof body.recurring !== 'boolean') {
    details.push({ field: 'recurring', message: 'Use true ou false.' })
  }
  if (details.length > 0) fail(details)
  return {
    type: body.type,
    description,
    amount,
    dueDate: body.dueDate,
    categoryId,
    recurring: body.recurring === true,
  }
}

/** POST /bills/:id/pay: `{ paidAt, amount }` (o valor pago pode ser diferente do previsto). */
export function validatePayment(body = {}) {
  const details = []
  if (!isValidDate(body.paidAt)) {
    details.push({ field: 'paidAt', message: 'Informe a data do pagamento.' })
  }
  const amount = validateAmount(body.amount, details)
  if (details.length > 0) fail(details)
  return { paidAt: body.paidAt, amount }
}

/** `?type=PAGAR|RECEBER&status=PENDENTE|VENCIDA|PAGA`, os dois opcionais (RN27.1). */
export function validateBillFilters(query = {}) {
  const details = []
  const filters = {}
  if (query.type !== undefined && query.type !== '') {
    if (BILL_TYPES.includes(query.type)) filters.type = query.type
    else details.push({ field: 'type', message: 'Use PAGAR ou RECEBER.' })
  }
  if (query.status !== undefined && query.status !== '') {
    if (Object.values(BILL_STATUS).includes(query.status)) filters.status = query.status
    else details.push({ field: 'status', message: 'Use PENDENTE, VENCIDA ou PAGA.' })
  }
  if (details.length > 0) fail(details, 'Verifique os filtros.')
  return filters
}
