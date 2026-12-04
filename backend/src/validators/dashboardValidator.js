import { AppError } from '../lib/errors.js'
import { addMonths, currentMonth, isValidMonth, monthsBetween } from '../rules/period.js'

export const DEFAULT_EVOLUTION_MONTHS = 6
export const MAX_EVOLUTION_MONTHS = 24
export const DEFAULT_RECENT = 5
export const MAX_RECENT = 20

const isPresent = (value) => value !== undefined && value !== ''

function fail(details) {
  throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os filtros.', details)
}

/** `?month=AAAA-MM`; vazio = mês atual. Mês inválido → 400. */
export function validateMonthQuery(query = {}) {
  const { month } = query
  if (!isPresent(month)) return { month: currentMonth() }
  if (!isValidMonth(month)) fail([{ field: 'month', message: 'Use um mês no formato AAAA-MM.' }])
  return { month }
}

/**
 * `?from=AAAA-MM&to=AAAA-MM`. Padrão: os últimos 6 meses, terminando no mês atual.
 * Só `to` → os 6 meses até ele; só `from` → de `from` até o mês atual. Até 24 meses.
 */
export function validateEvolutionQuery(query = {}) {
  const details = []
  for (const field of ['from', 'to']) {
    if (isPresent(query[field]) && !isValidMonth(query[field])) {
      details.push({ field, message: 'Use um mês no formato AAAA-MM.' })
    }
  }
  if (details.length > 0) fail(details)

  const to = isPresent(query.to) ? query.to : currentMonth()
  const from = isPresent(query.from) ? query.from : addMonths(to, 1 - DEFAULT_EVOLUTION_MONTHS)
  if (from > to)
    fail([{ field: 'to', message: 'O mês final precisa ser igual ou depois do inicial.' }])
  if (monthsBetween(from, to).length > MAX_EVOLUTION_MONTHS) {
    fail([{ field: 'from', message: `Escolha um período de até ${MAX_EVOLUTION_MONTHS} meses.` }])
  }
  return { from, to }
}

/** `?limit=` de 1 a 20; padrão 5. */
export function validateRecentQuery(query = {}) {
  if (!isPresent(query.limit)) return { limit: DEFAULT_RECENT }
  const limit = Number(query.limit)
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_RECENT) {
    fail([{ field: 'limit', message: `Use um número inteiro de 1 a ${MAX_RECENT}.` }])
  }
  return { limit }
}
