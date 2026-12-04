import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from './app.js'
import { signToken } from './lib/token.js'
import { validateBill, validateBillFilters, validatePayment } from './validators/billValidator.js'

// As rotas com o banco real estão em tests/integration/bills.test.js; aqui, a validação.
const fieldsOf = (fn) => {
  try {
    fn()
  } catch (error) {
    return error.details.map((d) => d.field)
  }
  return []
}
const rent = {
  type: 'PAGAR',
  description: 'Aluguel',
  amount: 1800,
  dueDate: '2026-12-10',
  categoryId: 'cat-moradia',
}

describe('validateBill (RN25.1 a RN25.3)', () => {
  it('campos obrigatórios e recorrência opcional (padrão: não repete)', () => {
    expect(validateBill(rent)).toEqual({ ...rent, recurring: false })
    expect(validateBill({ ...rent, recurring: true }).recurring).toBe(true)
    expect(fieldsOf(() => validateBill({}))).toEqual([
      'type',
      'description',
      'amount',
      'dueDate',
      'categoryId',
    ])
    expect(fieldsOf(() => validateBill({ ...rent, amount: 0, recurring: 'sim' }))).toEqual([
      'amount',
      'recurring',
    ])
  })

  it('pagamento: data e valor > 0', () => {
    expect(validatePayment({ paidAt: '2026-12-10', amount: 1799.995 })).toEqual({
      paidAt: '2026-12-10',
      amount: 1800,
    })
    expect(fieldsOf(() => validatePayment({ paidAt: 'ontem', amount: -1 }))).toEqual([
      'paidAt',
      'amount',
    ])
  })

  it('filtros: tipo e status opcionais', () => {
    expect(validateBillFilters({})).toEqual({})
    expect(validateBillFilters({ type: 'RECEBER', status: 'VENCIDA' })).toEqual({
      type: 'RECEBER',
      status: 'VENCIDA',
    })
    expect(fieldsOf(() => validateBillFilters({ type: 'X', status: 'atrasada' }))).toEqual([
      'type',
      'status',
    ])
  })
})

describe('rotas de contas', () => {
  it('dados inválidos → 400 antes de ir ao banco; sem token → 401', async () => {
    const auth = { Authorization: `Bearer ${signToken('user-a')}` }
    expect((await request(app).post('/api/bills').set(auth).send({})).status).toBe(400)
    expect((await request(app).post('/api/bills/x/pay').set(auth).send({})).status).toBe(400)
    expect((await request(app).get('/api/bills?status=X').set(auth)).status).toBe(400)
    expect((await request(app).get('/api/bills')).status).toBe(401)
  })
})
