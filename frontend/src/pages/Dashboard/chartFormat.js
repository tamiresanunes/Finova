// Formatos usados nos eixos dos gráficos do Dashboard

const shortMonth = new Intl.DateTimeFormat('pt-BR', { month: 'short' })

/** "2026-11" → "nov/26" */
export function formatShortMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number)
  const name = shortMonth.format(new Date(year, monthNumber - 1, 1)).replace('.', '')
  return `${name}/${String(year).slice(2)}`
}

const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

/** 12500 → "12,5 mil" */
export const compactNumber = (value) => compact.format(value)
