import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { signToken } from './lib/token.js'
import { currentMonth } from './rules/period.js'

// RN21.3: a rota só lê. O Prisma simulado falha em qualquer escrita, e a rota precisa funcionar.
const writes = vi.hoisted(() => [])
vi.mock('./lib/prisma.js', () => {
  const readOnly = (reads) =>
    new Proxy(reads, {
      get(target, method) {
        if (method in target) return target[method]
        return () => {
          writes.push(method)
          throw new Error(`escrita proibida: ${String(method)}`)
        }
      },
    })
  const transactions = [
    {
      type: 'ENTRADA',
      amount: '5000.00',
      description: 'Salário',
      date: new Date('2026-11-05'),
      categoryId: 'cat-salario',
    },
    {
      type: 'SAIDA',
      amount: '1800.00',
      description: 'Aluguel',
      date: new Date('2026-11-10'),
      categoryId: 'cat-moradia',
    },
  ]
  return {
    prisma: {
      transaction: readOnly({ findMany: async () => transactions }),
      category: readOnly({
        findMany: async () => [
          { id: 'cat-salario', name: 'Salário', isSystem: false },
          { id: 'cat-moradia', name: 'Moradia', isSystem: false },
        ],
      }),
      goal: readOnly({ findMany: async () => [] }),
      goalContribution: readOnly({ groupBy: async () => [] }),
    },
  }
})

const { default: app } = await import('./app.js')
const { validateInsightQuery } = await import('./validators/insightValidator.js')
const get = (query = '') =>
  request(app)
    .get(`/api/insights${query}`)
    .set('Authorization', `Bearer ${signToken('user-a')}`)

describe('GET /api/insights', () => {
  it('só lê dados: nenhuma escrita no banco (RN21.3)', async () => {
    const response = await get('?month=2026-11')
    expect(response.status).toBe(200)
    expect(response.body).toEqual([
      expect.objectContaining({
        type: 'taxa-poupanca',
        message: 'Você guardou 64% da sua renda neste mês.',
      }),
    ])
    expect(writes).toEqual([])
  })

  it('mês e limite: padrão mês atual e 5; inválidos → 400; sem token → 401', async () => {
    expect(validateInsightQuery({})).toEqual({ month: currentMonth(), limit: 5 })
    expect(validateInsightQuery({ month: '2026-11', limit: '3' })).toEqual({
      month: '2026-11',
      limit: 3,
    })
    for (const query of ['?limit=0', '?limit=6', '?limit=2.5', '?month=2026-13']) {
      expect((await get(query)).status).toBe(400)
    }
    expect((await request(app).get('/api/insights')).status).toBe(401)
  })
})
