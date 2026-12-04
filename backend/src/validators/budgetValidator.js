import { AppError } from '../lib/errors.js'
import { toMoney } from '../rules/money.js'
import { isValidMonth } from '../rules/period.js'
import { MAX_AMOUNT } from './transactionValidator.js'

const fail = (details) => {
  throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os campos destacados.', details)
}

/** Mês do caminho (`/budgets/:month`) em "AAAA-MM". */
export function validateMonthParam(month) {
  if (!isValidMonth(month)) fail([{ field: 'month', message: 'Use um mês no formato AAAA-MM.' }])
  return month
}

/**
 * Corpo do PUT: `{ items: [{ categoryId, limit }] }`. RN23.1 e RN23.2: limite > 0 e uma vez por
 * categoria. Se a categoria é de despesa (e não "Metas/Reserva") é conferido no serviço.
 * Cada erro vem com `field` = id da categoria, como no frontend.
 */
export function validateBudgetItems(body = {}) {
  if (!Array.isArray(body.items)) {
    fail([{ field: 'items', message: 'Envie a lista de limites do mês em "items".' }])
  }
  const details = []
  const seen = new Set()
  const items = body.items.map((item, index) => {
    const categoryId = typeof item?.categoryId === 'string' ? item.categoryId.trim() : ''
    const limit = toMoney(item?.limit)
    const field = categoryId || `items[${index}]`
    if (!categoryId) details.push({ field, message: 'Escolha a categoria.' })
    else if (seen.has(categoryId)) {
      details.push({ field, message: 'Esta categoria já tem limite neste mês.' })
    } else if (typeof item.limit === 'boolean' || !(limit > 0)) {
      details.push({ field, message: 'Informe um limite maior que zero.' })
    } else if (limit > MAX_AMOUNT) details.push({ field, message: 'Valor alto demais.' })
    seen.add(categoryId)
    return { categoryId, limit }
  })
  if (details.length > 0) fail(details)
  return items
}
