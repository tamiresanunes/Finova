// Filtros, busca e ordenação da tela de Transações (RF11 a RF13).
// Ficam na URL para continuar ao recarregar e poder ser compartilhados.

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
 * Filtros da tela → parâmetros da listagem (`GET /transactions`): o servidor filtra, busca,
 * ordena e pagina (RN11 a RN13). A faixa de valores inválida fica de fora (RN11.3).
 * @param {ReturnType<typeof readFilters>} filters
 * @param {number} pageSize
 */
export function filtersToQuery(filters, pageSize) {
  const useAmount = isAmountRangeValid(filters)
  return {
    q: filters.q.trim() || undefined,
    from: filters.from || undefined,
    to: filters.to || undefined,
    type: filters.type || undefined,
    categoryIds: filters.categoryIds,
    minAmount: useAmount ? (filters.min ?? undefined) : undefined,
    maxAmount: useAmount ? (filters.max ?? undefined) : undefined,
    sortBy: filters.sort.key,
    order: filters.sort.direction,
    page: filters.page,
    pageSize,
  }
}
