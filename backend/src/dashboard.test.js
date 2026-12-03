import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { signToken } from './lib/token.js'
import { currentMonth } from './rules/period.js'

// As somas são feitas pelo PostgreSQL (groupBy): aqui conferimos a consulta e a conta final.
// Os resultados com o banco real estão em tests/integration/dashboard.test.js.
const fake = vi.hoisted(() => ({ calls: [], results: [] }))
vi.mock('./lib/prisma.js', () => ({
  prisma: {
    transaction: {
      groupBy: async (args) => {
        fake.calls.push(args)
        return fake.results.shift() ?? []
      },
    },
    $transaction: (work) => Promise.all(work),
  },
}))

const { default: app } = await import('./app.js')
const summary = (query = '', user = 'user-a') =>
  request(app)
    .get(`/api/dashboard/summary${query}`)
    .set('Authorization', `Bearer ${signToken(user)}`)
const sums = (income, expense) => [
  ...(income === null ? [] : [{ type: 'ENTRADA', _sum: { amount: income } }]),
  ...(expense === null ? [] : [{ type: 'SAIDA', _sum: { amount: expense } }]),
]

beforeEach(() => {
  fake.calls.length = 0
  fake.results.length = 0
})

describe('GET /api/dashboard/summary', () => {
  it('saldo de todas as transações e totais só do mês pedido', async () => {
    fake.results.push(sums('33830.00', '25993.50'), sums('6200.00', '4161.70'))
    const response = await summary('?month=2026-11')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      month: '2026-11',
      balance: 7836.5,
      monthIncome: 6200,
      monthExpense: 4161.7,
    })
    const [allTime, ofMonth] = fake.calls
    expect(allTime).toEqual({ by: ['type'], where: { userId: 'user-a' }, _sum: { amount: true } })
    expect(ofMonth.where).toEqual({
      userId: 'user-a',
      date: { gte: new Date('2026-11-01T00:00:00Z'), lte: new Date('2026-11-30T00:00:00Z') },
    })
  })

  it('saldo negativo e mês sem transações', async () => {
    fake.results.push(sums(null, '80.00'), sums(null, null))
    const response = await summary('?month=2026-12')
    expect(response.body).toMatchObject({ balance: -80, monthIncome: 0, monthExpense: 0 })
  })

  it('sem mês, usa o mês atual', async () => {
    const response = await summary()
    expect(response.body.month).toBe(currentMonth())
  })

  it('mês inválido → 400, sem consultar o banco', async () => {
    for (const month of ['2026-13', 'dezembro', '2026-12-01']) {
      const response = await summary(`?month=${month}`)
      expect(response.status).toBe(400)
      expect(response.body.error.details).toEqual([
        { field: 'month', message: 'Use um mês no formato AAAA-MM.' },
      ])
    }
    expect(fake.calls).toHaveLength(0)
  })

  it('sem token → 401', async () => {
    expect((await request(app).get('/api/dashboard/summary')).status).toBe(401)
  })
})
