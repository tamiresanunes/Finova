import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { signToken } from './lib/token.js'
import { validateTransactionQuery } from './validators/transactionValidator.js'

// O filtro, a busca e a ordenação são feitos pelo PostgreSQL: aqui conferimos a consulta que a
// API manda para o Prisma e o formato da resposta. Os resultados com o banco real são da BE08.
const calls = vi.hoisted(() => ({ findMany: [], count: [] }))
vi.mock('./lib/prisma.js', () => {
  const row = {
    id: 'tx-1',
    userId: 'user-a',
    type: 'SAIDA',
    amount: '150.50', // o Prisma devolve Decimal; a API converte para número
    description: 'Supermercado',
    date: new Date('2026-11-20T00:00:00.000Z'),
    categoryId: 'cat-alimentacao',
    createdAt: new Date('2026-11-20T12:00:00.000Z'),
    updatedAt: new Date('2026-11-20T12:00:00.000Z'),
    category: { name: 'Alimentação', color: '#f59e0b' },
  }
  const transaction = {
    findMany: async (args) => (calls.findMany.push(args), [row]),
    count: async (args) => (calls.count.push(args), 41),
    groupBy: async () => [
      { type: 'ENTRADA', _sum: { amount: '6200.00' } },
      { type: 'SAIDA', _sum: { amount: '1280.40' } },
    ],
  }
  return { prisma: { transaction, $transaction: (work) => Promise.all(work) } }
})

const { default: app } = await import('./app.js')
const list = (query = '', user = 'user-a') =>
  request(app)
    .get(`/api/transactions${query}`)
    .set('Authorization', `Bearer ${signToken(user)}`)
const day = (iso) => new Date(`${iso}T00:00:00.000Z`)

beforeEach(() => {
  calls.findMany.length = 0
  calls.count.length = 0
})

describe('GET /api/transactions', () => {
  it('responde { data, meta }, com nome e cor da categoria em cada item', async () => {
    const response = await list()

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      data: [
        {
          id: 'tx-1',
          type: 'SAIDA',
          amount: 150.5,
          description: 'Supermercado',
          date: '2026-11-20',
          categoryId: 'cat-alimentacao',
          createdAt: '2026-11-20T12:00:00.000Z',
          updatedAt: '2026-11-20T12:00:00.000Z',
          category: { name: 'Alimentação', color: '#f59e0b' },
        },
      ],
      meta: {
        page: 1,
        pageSize: 20,
        total: 41,
        totals: { income: 6200, expense: 1280.4, balance: 4919.6 },
      },
    })
  })

  it('padrão: só do usuário logado, data decrescente com desempate pela criação, 20 por página', async () => {
    await list('', 'user-b')
    const [args] = calls.findMany

    expect(args.where).toEqual({ userId: 'user-b' })
    expect(args.orderBy).toEqual([{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }])
    expect(args).toMatchObject({ skip: 0, take: 20 })
    expect(calls.count[0].where).toEqual(args.where) // o total usa os mesmos filtros
  })

  it('aplica todos os filtros, a busca sem diferenciar maiúsculas e a página', async () => {
    await list(
      '?from=2026-11-01&to=2026-11-30&type=SAIDA&categoryIds=cat-a,cat-b' +
        '&minAmount=10&maxAmount=200.5&q=%20mercado%20&page=3&pageSize=10',
    )
    const [args] = calls.findMany

    expect(args.where).toEqual({
      userId: 'user-a',
      type: 'SAIDA',
      categoryId: { in: ['cat-a', 'cat-b'] },
      date: { gte: day('2026-11-01'), lte: day('2026-11-30') },
      amount: { gte: 10, lte: 200.5 },
      description: { contains: 'mercado', mode: 'insensitive' },
    })
    expect(args).toMatchObject({ skip: 20, take: 10 })
  })

  it('ordena por valor ou pelo nome da categoria, nos dois sentidos', async () => {
    await list('?sortBy=amount&order=asc')
    await list('?sortBy=category')

    expect(calls.findMany[0].orderBy[0]).toEqual({ amount: 'asc' })
    expect(calls.findMany[0].orderBy[1]).toEqual({ createdAt: 'asc' })
    expect(calls.findMany[1].orderBy[0]).toEqual({ category: { name: 'desc' } })
  })

  it('parâmetros inválidos → 400 com o erro de cada um, sem consultar o banco', async () => {
    const response = await list(
      '?from=ontem&type=X&minAmount=abc&sortBy=nome&order=cima&page=0&pageSize=500',
    )

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
    expect(response.body.error.details.map((d) => d.field)).toEqual([
      'from',
      'type',
      'minAmount',
      'sortBy',
      'order',
      'page',
      'pageSize',
    ])
    expect(calls.findMany).toHaveLength(0)
  })

  it('sem token → 401', async () => {
    expect((await request(app).get('/api/transactions')).status).toBe(401)
  })
})

describe('validateTransactionQuery', () => {
  it('sem parâmetros usa o padrão', () => {
    expect(validateTransactionQuery({})).toEqual({
      sortBy: 'date',
      order: 'desc',
      page: 1,
      pageSize: 20,
    })
  })

  it('aceita categoryIds separados por vírgula ou repetidos', () => {
    expect(validateTransactionQuery({ categoryIds: 'a, b,,c' }).categoryIds).toEqual([
      'a',
      'b',
      'c',
    ])
    expect(validateTransactionQuery({ categoryIds: ['a', 'b'] }).categoryIds).toEqual(['a', 'b'])
  })

  it('mínimo maior que o máximo e período invertido → 400', () => {
    const error = (query) => {
      try {
        validateTransactionQuery(query)
      } catch (e) {
        return e.details
      }
    }
    expect(error({ minAmount: '500', maxAmount: '100' })).toEqual([
      { field: 'maxAmount', message: 'O valor máximo precisa ser maior que o mínimo.' },
    ])
    expect(error({ from: '2026-12-01', to: '2026-11-01' })[0].field).toBe('to')
    expect(error({ from: '2026-02-30' })[0].field).toBe('from')
  })

  it('pageSize vai de 1 a 100, e valores vazios são ignorados', () => {
    expect(validateTransactionQuery({ pageSize: '100' }).pageSize).toBe(100)
    expect(() => validateTransactionQuery({ pageSize: '101' })).toThrow()
    expect(() => validateTransactionQuery({ page: '1.5' })).toThrow()
    expect(validateTransactionQuery({ q: '  ', type: '', from: '' })).toEqual(
      validateTransactionQuery({}),
    )
  })
})
