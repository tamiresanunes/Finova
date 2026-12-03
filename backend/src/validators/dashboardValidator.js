import { AppError } from '../lib/errors.js'
import { currentMonth, isValidMonth } from '../rules/period.js'

/** `?month=AAAA-MM`; vazio = mês atual. Mês inválido → 400. */
export function validateMonthQuery(query = {}) {
  const { month } = query
  if (month === undefined || month === '') return { month: currentMonth() }
  if (!isValidMonth(month)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os filtros.', [
      { field: 'month', message: 'Use um mês no formato AAAA-MM.' },
    ])
  }
  return { month }
}
