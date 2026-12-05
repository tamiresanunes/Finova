// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { DEFAULT_SORT, filtersToParams, filtersToQuery, readFilters } from './filterTransactions.js'
import { PERIODS, periodOf } from '../../utils/period.js'

const TODAY = '2026-11-25'
const range = (value) => PERIODS.find((p) => p.value === value).range(TODAY)

const filtersWith = (changes) => ({ ...readFilters(new URLSearchParams()), ...changes })

describe('atalhos de período', () => {
  it('calculam as datas a partir de hoje', () => {
    expect(range('este-mes')).toEqual({ from: '2026-11-01', to: '2026-11-30' })
    expect(range('mes-passado')).toEqual({ from: '2026-10-01', to: '2026-10-31' })
    expect(range('ultimos-3-meses')).toEqual({ from: '2026-09-01', to: '2026-11-30' })
    expect(range('este-ano')).toEqual({ from: '2026-01-01', to: '2026-12-31' })
  })

  it('reconhecem o atalho pelas datas', () => {
    expect(periodOf('2026-10-01', '2026-10-31', TODAY)).toBe('mes-passado')
    expect(periodOf('2026-10-05', '', TODAY)).toBe('personalizado')
    expect(periodOf('', '', TODAY)).toBe('')
  })
})

describe('filtersToQuery', () => {
  it('sem filtros: data decrescente, página 1, sem parâmetros vazios', () => {
    expect(filtersToQuery(filtersWith({}), 20)).toEqual({
      q: undefined,
      from: undefined,
      to: undefined,
      type: undefined,
      categoryIds: [],
      minAmount: undefined,
      maxAmount: undefined,
      sortBy: 'date',
      order: 'desc',
      page: 1,
      pageSize: 20,
    })
  })

  it('leva filtros, busca, ordenação e página para a API', () => {
    const filters = filtersWith({
      q: '  pão ',
      ...range('mes-passado'),
      categoryIds: ['cat-a', 'cat-l'],
      type: 'SAIDA',
      min: 10,
      max: 200,
      sort: { key: 'amount', direction: 'asc' },
      page: 3,
    })
    expect(filtersToQuery(filters, 20)).toEqual({
      q: 'pão',
      from: '2026-10-01',
      to: '2026-10-31',
      type: 'SAIDA',
      categoryIds: ['cat-a', 'cat-l'],
      minAmount: 10,
      maxAmount: 200,
      sortBy: 'amount',
      order: 'asc',
      page: 3,
      pageSize: 20,
    })
  })

  it('ignora a faixa de valores se o mínimo passar do máximo (RN11.3)', () => {
    expect(filtersToQuery(filtersWith({ min: 500, max: 100 }), 20)).toMatchObject({
      minAmount: undefined,
      maxAmount: undefined,
    })
  })
})

describe('filtros na URL', () => {
  it('vão e voltam da URL sem perder nada', () => {
    const filters = filtersWith({
      q: 'pão',
      from: '2026-10-01',
      to: '2026-10-31',
      categoryIds: ['cat-a', 'cat-l'],
      type: 'SAIDA',
      min: 10.5,
      max: 200,
      sort: { key: 'amount', direction: 'asc' },
      page: 3,
    })
    const params = filtersToParams(filters)
    expect(params.get('de')).toBe('2026-10-01')
    expect(params.get('ate')).toBe('2026-10-31')
    expect(readFilters(params)).toEqual(filters)
  })

  it('a ordem padrão e a página 1 não aparecem na URL', () => {
    expect(filtersToParams(filtersWith({ sort: DEFAULT_SORT, page: 1 })).toString()).toBe('')
  })

  it('ignora valores inválidos', () => {
    const filters = readFilters(new URLSearchParams('tipo=X&ordem=nome&pagina=-2'))
    expect(filters).toMatchObject({ type: '', sort: DEFAULT_SORT, page: 1 })
  })
})
