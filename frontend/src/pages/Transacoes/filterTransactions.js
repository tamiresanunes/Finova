import { addMonths, monthOf } from '../../utils/date.js'
import { normalizeText } from '../../utils/format.js'

// Filtros, busca e ordenação da tela de Transações (RF11 a RF13).
// Ficam na URL para continuar ao recarregar e poder ser compartilhados.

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

const SORT_KEYS = { data: 'date', valor: 'amount', categoria: 'category' }
const SORT_PARAMS = Object.fromEntries(
  Object.entries(SORT_KEYS).map(([param, key]) => [key, param]),
)

export const DEFAULT_SORT = { key: 'date', direction: 'desc' }

const toNumber = (value) => (value === null || value === '' ? null : Number(value))

/** Lê os filtros dos parâmetros da URL. */
export function readFilters(params) {
  const sortKey = SORT_KEYS[params.get('ordem')]
  const direction = params.get('sentido')
  return {
    q: params.get('q') ?? '',
    from: params.get('de') ?? '',
    to: params.get('ate') ?? '',
    categoryIds: params.get('categorias')?.split(',').filter(Boolean) ?? [],
    type: ['ENTRADA', 'SAIDA'].includes(params.get('tipo')) ? params.get('tipo') : '',
    min: toNumber(params.get('min')),
    max: toNumber(params.get('max')),
    sort: sortKey
      ? { key: sortKey, direction: direction === 'asc' ? 'asc' : 'desc' }
      : DEFAULT_SORT,
    page: Math.max(1, Number(params.get('pagina')) || 1),
  }
}

/** Parâmetros da URL para os filtros (os vazios ficam de fora). */
export function filtersToParams(filters) {
  const params = new URLSearchParams()
  const set = (name, value) => {
    if (value !== '' && value !== null && value !== undefined) params.set(name, String(value))
  }
  set('q', filters.q.trim())
  set('de', filters.from)
  set('ate', filters.to)
  set('categorias', filters.categoryIds.join(','))
  set('tipo', filters.type)
  set('min', filters.min)
  set('max', filters.max)
  if (filters.sort.key !== DEFAULT_SORT.key || filters.sort.direction !== DEFAULT_SORT.direction) {
    set('ordem', SORT_PARAMS[filters.sort.key])
    set('sentido', filters.sort.direction)
  }
  if (filters.page > 1) set('pagina', filters.page)
  return params
}

/** Algum filtro ou busca ativo (a ordenação não conta). */
export const hasActiveFilters = (f) =>
  Boolean(f.q.trim() || f.from || f.to || f.categoryIds.length || f.type) ||
  f.min !== null ||
  f.max !== null

/** RN11.3: a faixa de valores só vale se o mínimo não passar do máximo. */
export const isAmountRangeValid = ({ min, max }) => min === null || max === null || min <= max

/**
 * Aplica período, categorias, tipo, faixa de valores e busca, e ordena (RN11 a RN13).
 * @param {object[]} transactions
 * @param {ReturnType<typeof readFilters>} filters
 * @param {Map<string, { name: string }>} categoryById
 */
export function applyFilters(transactions, filters, categoryById) {
  const search = normalizeText(filters.q.trim())
  const categories = new Set(filters.categoryIds)
  const useAmount = isAmountRangeValid(filters)

  const filtered = transactions.filter(
    (t) =>
      (!filters.from || t.date >= filters.from) &&
      (!filters.to || t.date <= filters.to) &&
      (categories.size === 0 || categories.has(t.categoryId)) &&
      (!filters.type || t.type === filters.type) &&
      (!useAmount || filters.min === null || t.amount >= filters.min) &&
      (!useAmount || filters.max === null || t.amount <= filters.max) &&
      (!search || normalizeText(t.description).includes(search)),
  )

  const nameOf = (t) => categoryById.get(t.categoryId)?.name ?? ''
  const compareBy = {
    date: (a, b) => a.date.localeCompare(b.date),
    amount: (a, b) => a.amount - b.amount,
    category: (a, b) => nameOf(a).localeCompare(nameOf(b), 'pt-BR'),
  }
  const factor = filters.sort.direction === 'asc' ? 1 : -1
  // Empate: a mais recente primeiro, e no mesmo dia a cadastrada por último
  const tieBreak = (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)

  return filtered.sort((a, b) => factor * compareBy[filters.sort.key](a, b) || tieBreak(a, b))
}
