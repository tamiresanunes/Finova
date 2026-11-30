import { addMonths, monthOf } from './date.js'

// Atalhos de período usados nos filtros (Transações e Relatórios).

const endOfMonth = (month) => {
  const [year, monthNumber] = month.split('-').map(Number)
  const day = new Date(year, monthNumber, 0).getDate()
  return `${month}-${String(day).padStart(2, '0')}`
}

/** Atalhos de período. `range(hoje)` devolve as datas "AAAA-MM-DD" de início e fim. */
export const PERIODS = [
  {
    value: 'este-mes',
    label: 'Este mês',
    range: (today) => ({ from: `${monthOf(today)}-01`, to: endOfMonth(monthOf(today)) }),
  },
  {
    value: 'mes-passado',
    label: 'Mês passado',
    range: (today) => {
      const month = monthOf(addMonths(`${monthOf(today)}-01`, -1))
      return { from: `${month}-01`, to: endOfMonth(month) }
    },
  },
  {
    value: 'ultimos-3-meses',
    label: 'Últimos 3 meses',
    range: (today) => ({
      from: addMonths(`${monthOf(today)}-01`, -2),
      to: endOfMonth(monthOf(today)),
    }),
  },
  {
    value: 'ultimos-6-meses',
    label: 'Últimos 6 meses',
    range: (today) => ({
      from: addMonths(`${monthOf(today)}-01`, -5),
      to: endOfMonth(monthOf(today)),
    }),
  },
  {
    value: 'este-ano',
    label: 'Este ano',
    range: (today) => ({ from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` }),
  },
]

/** Qual atalho corresponde às datas: valor do atalho, 'personalizado' ou '' (todo o período). */
export function periodOf(from, to, today) {
  if (!from && !to) return ''
  const preset = PERIODS.find((period) => {
    const range = period.range(today)
    return range.from === from && range.to === to
  })
  return preset?.value ?? 'personalizado'
}
