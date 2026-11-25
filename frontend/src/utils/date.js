// Datas no formato da API: "AAAA-MM-DD", sempre no fuso local.

const pad = (number) => String(number).padStart(2, '0')

/** Date → "AAAA-MM-DD". */
export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Data de hoje em "AAAA-MM-DD". */
export const today = () => toISODate(new Date())

/** "AAAA-MM-DD" ou "AAAA-MM" → "AAAA-MM". */
export const monthOf = (isoDate) => isoDate.slice(0, 7)

/** Soma dias a uma data "AAAA-MM-DD". */
export function addDays(isoDate, days) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return toISODate(new Date(year, month - 1, day + days))
}

/**
 * Soma meses a uma data "AAAA-MM-DD". Se o dia não existe no mês de destino,
 * usa o último dia dele (31/01 + 1 mês = 28/02).
 */
export function addMonths(isoDate, months) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const lastDay = new Date(year, month - 1 + months + 1, 0)
  return toISODate(
    new Date(lastDay.getFullYear(), lastDay.getMonth(), Math.min(day, lastDay.getDate())),
  )
}

/** Dias de `from` até `to` (negativo se `to` vem antes). Não sofre com horário de verão. */
export function diffDays(from, to) {
  const toUTC = (isoDate) => {
    const [year, month, day] = isoDate.split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return Math.round((toUTC(to) - toUTC(from)) / 86_400_000)
}

const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

/** "2026-11" → "novembro de 2026". */
export function formatMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number)
  return monthFormatter.format(new Date(year, monthNumber - 1, 1))
}
