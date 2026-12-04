import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from './app.js'
import { signToken } from './lib/token.js'
import { addMonths, today } from './rules/period.js'
import {
  validateContribution,
  validateGoal,
  validateGoalFilter,
} from './validators/goalValidator.js'

// O CRUD com o banco real está em tests/integration/goals.test.js; aqui, a validação.
const future = `${addMonths(today().slice(0, 7), 6)}-15`
const valid = { name: 'Viagem', targetAmount: 5000, deadline: future }
const fieldsOf = (fn) => {
  try {
    fn()
  } catch (error) {
    return error.details.map((d) => d.field)
  }
  return []
}

describe('validateGoal (RN14.1, RN14.2)', () => {
  it('nome, valor alvo > 0 e prazo obrigatórios', () => {
    expect(fieldsOf(() => validateGoal({}, { isNew: true }))).toEqual([
      'name',
      'targetAmount',
      'deadline',
    ])
    expect(fieldsOf(() => validateGoal({ ...valid, targetAmount: -1 }, { isNew: false }))).toEqual([
      'targetAmount',
    ])
  })

  it('ao criar, prazo no passado → erro; hoje é aceito; ao editar, o passado é aceito', () => {
    const past = { ...valid, deadline: '2020-01-01' }
    expect(fieldsOf(() => validateGoal(past, { isNew: true }))).toEqual(['deadline'])
    expect(fieldsOf(() => validateGoal({ ...valid, deadline: today() }, { isNew: true }))).toEqual(
      [],
    )
    expect(validateGoal(past, { isNew: false })).toEqual({ ...past })
  })

  it('initialAmount opcional: de 0 ao valor alvo', () => {
    expect(validateGoal(valid, { isNew: true }).initialAmount).toBe(0)
    expect(validateGoal({ ...valid, initialAmount: 10.005 }, { isNew: true }).initialAmount).toBe(
      10.01,
    )
    for (const initialAmount of [-1, 5000.01, 'abc', true]) {
      expect(fieldsOf(() => validateGoal({ ...valid, initialAmount }, { isNew: true }))).toEqual([
        'initialAmount',
      ])
    }
  })

  it('filtro de status: active, completed ou all (padrão)', () => {
    expect(validateGoalFilter({})).toEqual({ status: 'all' })
    expect(validateGoalFilter({ status: 'active' })).toEqual({ status: 'active' })
    expect(fieldsOf(() => validateGoalFilter({ status: 'ativas' }))).toEqual(['status'])
  })
})

describe('rotas de metas', () => {
  it('dados inválidos → 400 antes de ir ao banco; sem token → 401', async () => {
    const auth = { Authorization: `Bearer ${signToken('user-a')}` }
    const response = await request(app).post('/api/goals').set(auth).send({ name: '' })
    expect(response.status).toBe(400)
    expect((await request(app).get('/api/goals?status=x').set(auth)).status).toBe(400)
    expect((await request(app).get('/api/goals')).status).toBe(401)
  })
})

describe('validateContribution (RF28)', () => {
  const aporte = { kind: 'APORTE', amount: 300, date: '2026-11-10', source: 'TRANSACAO' }

  it('aceita aporte e resgate, do saldo ou manuais', () => {
    expect(validateContribution(aporte)).toEqual(aporte)
    expect(validateContribution({ ...aporte, kind: 'RESGATE', source: 'MANUAL' })).toMatchObject({
      kind: 'RESGATE',
      source: 'MANUAL',
    })
    expect(validateContribution({ ...aporte, amount: 10.005 }).amount).toBe(10.01)
  })

  it('tipo, valor > 0, data e origem obrigatórios', () => {
    expect(fieldsOf(() => validateContribution({}))).toEqual(['kind', 'amount', 'date', 'source'])
    for (const amount of [0, -5, 'abc', true]) {
      expect(fieldsOf(() => validateContribution({ ...aporte, amount }))).toEqual(['amount'])
    }
    expect(fieldsOf(() => validateContribution({ ...aporte, date: '2026-02-30' }))).toEqual([
      'date',
    ])
  })

  it('dados inválidos → 400 na rota, antes de ir ao banco', async () => {
    const response = await request(app)
      .post('/api/goals/qualquer/contributions')
      .set('Authorization', `Bearer ${signToken('user-a')}`)
      .send({ kind: 'X' })
    expect(response.status).toBe(400)
  })
})
