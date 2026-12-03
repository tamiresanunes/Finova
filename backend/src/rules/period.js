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
