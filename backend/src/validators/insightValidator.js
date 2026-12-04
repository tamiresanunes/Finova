import { AppError } from '../lib/errors.js'
import { MAX_INSIGHTS } from '../rules/insights/index.js'
import { validateMonthQuery } from './dashboardValidator.js'

/** `?month=AAAA-MM&limit=5`: mês (padrão: o atual) e de 1 a 5 insights (padrão 5). */
export function validateInsightQuery(query = {}) {
  const { month } = validateMonthQuery(query)
  if (query.limit === undefined || query.limit === '') return { month, limit: MAX_INSIGHTS }
  const limit = Number(query.limit)
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_INSIGHTS) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os filtros.', [
      { field: 'limit', message: `Use um número inteiro de 1 a ${MAX_INSIGHTS}.` },
    ])
  }
  return { month, limit }
}
