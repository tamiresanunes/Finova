import { AppError } from '../lib/errors.js'
import { addMonthsToDate, isValidMonth } from '../rules/period.js'
import { isValidDate } from './transactionValidator.js'

export const MAX_REPORT_MONTHS = 24
export const MIN_COMPARE = 2
export const MAX_COMPARE = 6

const fail = (details) => {
  throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os filtros.', details)
}

/**
 * `?from=AAAA-MM-DD&to=AAAA-MM-DD` (RN17.1, RN19.1): qualquer intervalo, com os dois dias
 * incluídos, de até 24 meses. Data inicial depois da final → 400.
 */
export function validateReportPeriod(query = {}) {
  const details = []
  for (const field of ['from', 'to']) {
    if (!isValidDate(query[field])) {
      details.push({ field, message: 'Use uma data no formato AAAA-MM-DD.' })
    }
  }
  if (details.length > 0) fail(details)

  const { from, to } = query
  if (from > to)
    fail([{ field: 'to', message: 'A data final precisa ser igual ou depois da inicial.' }])
  if (to >= addMonthsToDate(from, MAX_REPORT_MONTHS)) {
    fail([{ field: 'to', message: `Escolha um período de até ${MAX_REPORT_MONTHS} meses.` }])
  }
  return { from, to }
}

/** `?months=AAAA-MM,AAAA-MM,...`: de 2 a 6 meses diferentes (repetidos contam uma vez). */
export function validateCompareMonths(query = {}) {
  const months = [query.months]
    .flat()
    .flatMap((value) => (typeof value === 'string' ? value.split(',') : []))
    .map((value) => value.trim())
    .filter(Boolean)
  if (months.some((month) => !isValidMonth(month))) {
    fail([{ field: 'months', message: 'Use meses no formato AAAA-MM, separados por vírgula.' }])
  }
  const unique = [...new Set(months)].sort()
  if (unique.length < MIN_COMPARE || unique.length > MAX_COMPARE) {
    fail([{ field: 'months', message: `Escolha de ${MIN_COMPARE} a ${MAX_COMPARE} meses.` }])
  }
  return { months: unique }
}
