import { AppError } from '../lib/errors.js'
import { TRANSACTION_TYPES } from './categoryValidator.js'

// Decimal(12,2): até 9.999.999.999,99
const MAX_AMOUNT = 9_999_999_999.99
const MAX_DESCRIPTION = 120
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** "AAAA-MM-DD" que existe no calendário (recusa 2026-02-30). */
export function isValidDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

export const SORT_FIELDS = ['date', 'amount', 'category']
export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

/** "a,b" ou ?categoryIds=a&categoryIds=b → ['a', 'b'] */
const listOf = (value) =>
  [value]
    .flat()
    .flatMap((item) => (typeof item === 'string' ? item.split(',') : []))
    .map((item) => item.trim())
    .filter(Boolean)

const isPresent = (value) => value !== undefined && value !== ''

/**
 * RF10 a RF13: filtros, busca, ordenação e paginação da listagem.
 * Padrão: data decrescente, página 1 com 20 itens. Parâmetro inválido → 400 com o erro de cada um.
 */
export function validateTransactionQuery(query = {}) {
  const details = []
  const invalid = (field, message) => details.push({ field, message })
  const filters = {}

  for (const field of ['from', 'to']) {
    if (!isPresent(query[field])) continue
    if (isValidDate(query[field])) filters[field] = query[field]
    else invalid(field, 'Use uma data no formato AAAA-MM-DD.')
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    invalid('to', 'A data final precisa ser igual ou depois da inicial.')
  }

  if (isPresent(query.type)) {
    if (TRANSACTION_TYPES.includes(query.type)) filters.type = query.type
    else invalid('type', 'Use ENTRADA ou SAIDA.')
  }

  const categoryIds = listOf(query.categoryIds)
  if (categoryIds.length > 0) filters.categoryIds = categoryIds

  for (const field of ['minAmount', 'maxAmount']) {
    if (!isPresent(query[field])) continue
    const value = Number(query[field])
    if (Number.isFinite(value) && value >= 0) filters[field] = toMoney(value)
    else invalid(field, 'Use um valor numérico maior ou igual a zero.')
  }
  if (
    filters.minAmount !== undefined &&
    filters.maxAmount !== undefined &&
    filters.minAmount > filters.maxAmount
  ) {
    invalid('maxAmount', 'O valor máximo precisa ser maior que o mínimo.')
  }

  const q = typeof query.q === 'string' ? query.q.trim() : ''
  if (q) filters.q = q

  const sortBy = isPresent(query.sortBy) ? query.sortBy : 'date'
  if (!SORT_FIELDS.includes(sortBy)) invalid('sortBy', 'Use date, amount ou category.')
  const order = isPresent(query.order) ? query.order : 'desc'
  if (!['asc', 'desc'].includes(order)) invalid('order', 'Use asc ou desc.')

  const page = isPresent(query.page) ? Number(query.page) : 1
  if (!Number.isInteger(page) || page < 1) invalid('page', 'Use um número inteiro a partir de 1.')
  const pageSize = isPresent(query.pageSize) ? Number(query.pageSize) : DEFAULT_PAGE_SIZE
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    invalid('pageSize', `Use um número inteiro de 1 a ${MAX_PAGE_SIZE}.`)
  }

  if (details.length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os filtros da listagem.', details)
  }
  return { ...filters, sortBy, order, page, pageSize }
}

/** Arredonda para centavos. */
const toMoney = (value) => Math.round(Number(value) * 100) / 100

/**
 * RN08.1 a RN08.3: data, descrição, categoria, valor e tipo obrigatórios; valor > 0;
 * tipo ENTRADA ou SAIDA. Se a categoria existe e combina com o tipo é conferido no serviço.
 * @returns {{ type: string, amount: number, description: string, date: string, categoryId: string }}
 */
export function validateTransaction(body = {}) {
  const details = []
  const amount = toMoney(body.amount)
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const categoryId = typeof body.categoryId === 'string' ? body.categoryId.trim() : ''

  if (!TRANSACTION_TYPES.includes(body.type)) {
    details.push({ field: 'type', message: 'Escolha Entrada ou Saída.' })
  }
  if (typeof body.amount === 'boolean' || !(amount > 0)) {
    details.push({ field: 'amount', message: 'Informe um valor maior que zero.' })
  } else if (amount > MAX_AMOUNT) {
    details.push({ field: 'amount', message: 'Valor alto demais.' })
  }
  if (!isValidDate(body.date)) details.push({ field: 'date', message: 'Informe a data.' })
  if (!description) {
    details.push({ field: 'description', message: 'Informe a descrição.' })
  } else if (description.length > MAX_DESCRIPTION) {
    details.push({
      field: 'description',
      message: `Use no máximo ${MAX_DESCRIPTION} caracteres.`,
    })
  }
  if (!categoryId) details.push({ field: 'categoryId', message: 'Escolha a categoria.' })

  if (details.length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os campos destacados.', details)
  }
  return { type: body.type, amount, description, date: body.date, categoryId }
}
