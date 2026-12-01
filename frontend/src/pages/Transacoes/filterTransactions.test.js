// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { DEFAULT_SORT, applyFilters, filtersToParams, readFilters } from './filterTransactions.js'
import { PERIODS, periodOf } from '../../utils/period.js'

const TODAY = '2026-11-25'
const range = (value) => PERIODS.find((p) => p.value === value).range(TODAY)

const categoryById = new Map([
  ['cat-a', { name: 'Alimentação' }],
  ['cat-l', { name: 'Lazer' }],
  ['cat-s', { name: 'Salário' }],
])

let seq = 0
const tx = (date, amount, categoryId, description, type = 'SAIDA') => ({
  id: `t${++seq}`,
  date,
  amount,
  categoryId,
  description,
  type,
  createdAt: `${date}T12:00:0${seq % 10}.000Z`,
})

const transactions = [
  tx('2026-11-20', 50, 'cat-a', 'Padaria Pão Quente'),
  tx('2026-11-05', 6200, 'cat-s', 'Salário', 'ENTRADA'),
  tx('2026-10-15', 180, 'cat-l', 'Show'),
  tx('2026-09-02', 960, 'cat-a', 'Compra no atacado'),
  tx('2025-12-30', 75, 'cat-l', 'Cinema'),
]

const filtersWith = (changes) => ({ ...readFilters(new URLSearchParams()), ...changes })
const descriptions = (list) => list.map((t) => t.description)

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

describe('applyFilters', () => {
  it('sem filtros, ordena da mais recente para a mais antiga', () => {
    expect(descriptions(applyFilters(transactions, filtersWith({}), categoryById))).toEqual([
      'Padaria Pão Quente',
      'Salário',
      'Show',
      'Compra no atacado',
      'Cinema',
    ])
  })

  it('filtra por período (datas inclusivas)', () => {
    const result = applyFilters(transactions, filtersWith(range('mes-passado')), categoryById)
    expect(descriptions(result)).toEqual(['Show'])
  })

  it('filtra por uma ou mais categorias', () => {
    const result = applyFilters(
      transactions,
      filtersWith({ categoryIds: ['cat-l', 'cat-s'] }),
      categoryById,
    )
    expect(descriptions(result)).toEqual(['Salário', 'Show', 'Cinema'])
  })

  it('filtra por faixa de valores e ignora a faixa se o mínimo passar do máximo', () => {
    expect(
      descriptions(applyFilters(transactions, filtersWith({ min: 75, max: 180 }), categoryById)),
    ).toEqual(['Show', 'Cinema'])
    expect(
      applyFilters(transactions, filtersWith({ min: 500, max: 100 }), categoryById),
    ).toHaveLength(5)
  })

  it('busca sem diferenciar maiúsculas e acentos', () => {
    expect(
      descriptions(applyFilters(transactions, filtersWith({ q: 'pao QUENTE' }), categoryById)),
    ).toEqual(['Padaria Pão Quente'])
    expect(
      descriptions(applyFilters(transactions, filtersWith({ q: 'SALARIO' }), categoryById)),
    ).toEqual(['Salário'])
  })

  it('combina filtros, busca e ordenação', () => {
    const result = applyFilters(
      transactions,
      filtersWith({
        type: 'SAIDA',
        from: '2026-01-01',
        categoryIds: ['cat-a', 'cat-l'],
        sort: { key: 'amount', direction: 'asc' },
      }),
      categoryById,
    )
    expect(descriptions(result)).toEqual(['Padaria Pão Quente', 'Show', 'Compra no atacado'])
  })

  it('ordena por categoria em ordem alfabética', () => {
    const result = applyFilters(
      transactions,
      filtersWith({ sort: { key: 'category', direction: 'asc' } }),
      categoryById,
    )
    expect(result.map((t) => categoryById.get(t.categoryId).name)).toEqual([
      'Alimentação',
      'Alimentação',
      'Lazer',
      'Lazer',
      'Salário',
    ])
  })

  it('não altera a lista recebida', () => {
    const copy = [...transactions]
    applyFilters(
      transactions,
      filtersWith({ sort: { key: 'amount', direction: 'asc' } }),
      categoryById,
    )
    expect(transactions).toEqual(copy)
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
