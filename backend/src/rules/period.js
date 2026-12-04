// Meses no formato "AAAA-MM", como no frontend (src/utils/date.js).

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

// "Hoje" é o dia no Brasil, não o do servidor (que roda em UTC na Vercel)
export const TIME_ZONE = 'America/Sao_Paulo'

export const isValidMonth = (value) => typeof value === 'string' && MONTH.test(value)

/** Mês atual em "AAAA-MM", no fuso do Brasil. */
export function currentMonth(now = new Date(), timeZone = TIME_ZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit' })
    .formatToParts(now)
    .reduce((acc, { type, value }) => ({ ...acc, [type]: value }), {})
  return `${parts.year}-${parts.month}`
}

/** "AAAA-MM-DD" → "AAAA-MM" */
export const monthOf = (isoDate) => isoDate.slice(0, 7)

/** Soma dias a uma data "AAAA-MM-DD". */
export function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Data de hoje em "AAAA-MM-DD", no fuso do Brasil. */
export function today(now = new Date(), timeZone = TIME_ZONE) {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now)
}

/** Dias entre duas datas "AAAA-MM-DD" (to − from), sem efeito de fuso ou horário de verão. */
export function diffDays(from, to) {
  const toUTC = (isoDate) => {
    const [year, month, day] = isoDate.split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return Math.round((toUTC(to) - toUTC(from)) / 86_400_000)
}

/**
 * Mesma data no mês seguinte (ou `months` adiante), como no frontend: o dia 31 vira o último
 * dia de meses mais curtos. addMonthsToDate('2027-01-31', 1) → '2027-02-28'
 */
export function addMonthsToDate(isoDate, months) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay)))
    .toISOString()
    .slice(0, 10)
}

/** Soma meses: addMonths('2026-12', 1) → '2027-01'. */
export function addMonths(month, amount) {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, monthNumber - 1 + amount, 1))
  return date.toISOString().slice(0, 7)
}

/** Meses de `from` a `to`, os dois inclusive: ['2026-11', '2026-12', '2027-01'] */
export function monthsBetween(from, to) {
  const months = []
  for (let month = from; month <= to; month = addMonths(month, 1)) months.push(month)
  return months
}

/**
 * Primeiro e último dia do mês, como Date à meia-noite UTC (o banco guarda só o dia).
 * @param {string} month "AAAA-MM"
 * @returns {{ from: Date, to: Date }}
 */
export function monthRange(month) {
  const [year, monthNumber] = month.split('-').map(Number)
  return {
    from: new Date(Date.UTC(year, monthNumber - 1, 1)),
    to: new Date(Date.UTC(year, monthNumber, 0)),
  }
}
