import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { signToken } from './lib/token.js'

const fake = vi.hoisted(() => ({ db: null }))
vi.mock('./lib/prisma.js', async () => {
  const { createFakePrisma } = await import('./test/fakePrisma.js')
  fake.db = createFakePrisma(['category', 'transaction', 'goalContribution', 'bill'])
  return { prisma: fake.db.prisma }
})

const { default: app } = await import('./app.js')
const { data } = fake.db

const as = (userId) => ({ Authorization: `Bearer ${signToken(userId)}` })
const api = {
  create: (user, body) => request(app).post('/api/transactions').set(as(user)).send(body),
  get: (user, id) => request(app).get(`/api/transactions/${id}`).set(as(user)),
  update: (user, id, body) => request(app).put(`/api/transactions/${id}`).set(as(user)).send(body),
  remove: (user, id) => request(app).delete(`/api/transactions/${id}`).set(as(user)),
}

const day = (iso) => new Date(`${iso}T00:00:00.000Z`)
const market = {
  type: 'SAIDA',
  amount: 150.5,
  description: 'Supermercado',
  date: '2026-11-20',
  categoryId: 'cat-alimentacao',
}

beforeEach(() => {
  for (const table of Object.keys(data)) data[table].length = 0
  data.category.push(
    {
      id: 'cat-salario',
      name: 'Salário',
      type: 'ENTRADA',
      isDefault: true,
      isSystem: false,
      userId: null,
    },
    {
      id: 'cat-alimentacao',
      name: 'Alimentação',
      type: 'SAIDA',
      isDefault: true,
      isSystem: false,
      userId: null,
    },
    {
      id: 'cat-metas-reserva',
      name: 'Metas/Reserva',
      type: null,
      isDefault: true,
      isSystem: true,
      userId: null,
    },
    {
      id: 'cat-pets-b',
      name: 'Pets',
      type: 'SAIDA',
      isDefault: false,
      isSystem: false,
      userId: 'user-b',
    },
  )
})

/** Transação de aporte (SAIDA) ou resgate (ENTRADA) com o aporte ligado, como a tela de Metas cria. */
function seedGoalTransaction({ type, amount }) {
  const transaction = {
    id: `tx-goal-${type}`,
    userId: 'user-a',
    categoryId: 'cat-metas-reserva',
    type,
    amount,
    description: `${type === 'SAIDA' ? 'Aporte' : 'Resgate'}: Viagem`,
    date: day('2026-11-10'),
    createdAt: new Date(),
    updatedAt: new Date(),
  }
  data.transaction.push(transaction)
  data.goalContribution.push({
    id: `contribution-${type}`,
    goalId: 'goal-1',
    amount: type === 'SAIDA' ? amount : -amount,
    date: transaction.date,
    source: 'TRANSACAO',
    transactionId: transaction.id,
  })
  return transaction
}

describe('POST /api/transactions', () => {
  it('cria a transação → 201, com valor em número e data sem horário', async () => {
    const response = await api.create('user-a', { ...market, description: '  Supermercado ' })

    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({ ...market, id: expect.any(String) })
    expect(data.transaction[0]).toMatchObject({ userId: 'user-a', date: day('2026-11-20') })
  })

  it('arredonda o valor para centavos', async () => {
    const response = await api.create('user-a', { ...market, amount: 10.005 })
    expect(response.body.amount).toBe(10.01)
  })

  it('campos obrigatórios, valor > 0 e tipo válido (RN08.1 a RN08.3) → 400', async () => {
    const response = await api.create('user-a', {
      type: 'OUTRO',
      amount: 0,
      date: '2026-02-30',
      description: ' ',
    })

    expect(response.status).toBe(400)
    expect(response.body.error.details.map((d) => d.field)).toEqual([
      'type',
      'amount',
      'date',
      'description',
      'categoryId',
    ])
  })

  it('valor negativo, em texto ou alto demais → 400', async () => {
    for (const amount of [-10, 'abc', true, 10_000_000_000]) {
      const response = await api.create('user-a', { ...market, amount })
      expect(response.status).toBe(400)
      expect(response.body.error.details[0].field).toBe('amount')
    }
  })

  it('categoria de tipo diferente da transação → 400', async () => {
    const response = await api.create('user-a', { ...market, categoryId: 'cat-salario' })
    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual([
      { field: 'categoryId', message: 'Escolha uma categoria do mesmo tipo da transação.' },
    ])
  })

  it('categoria de outro usuário ou inexistente → 400', async () => {
    for (const categoryId of ['cat-pets-b', 'nao-existe']) {
      const response = await api.create('user-a', { ...market, categoryId })
      expect(response.status).toBe(400)
      expect(response.body.error.details[0].message).toBe('Categoria não encontrada.')
    }
  })

  it('"Metas/Reserva" não pode ser usada direto: aportes são feitos pela tela de Metas', async () => {
    const response = await api.create('user-a', { ...market, categoryId: 'cat-metas-reserva' })
    expect(response.status).toBe(400)
    expect(data.transaction).toHaveLength(0)
  })
})

describe('GET e PUT /api/transactions/:id', () => {
  it('lê a transação → 200', async () => {
    const { body } = await api.create('user-a', market)
    const response = await api.get('user-a', body.id)
    expect(response.status).toBe(200)
    expect(response.body).toEqual(body)
  })

  it('edita a transação → 200 e a resposta já tem os valores novos (RN09.1)', async () => {
    const { body } = await api.create('user-a', market)
    const response = await api.update('user-a', body.id, {
      ...market,
      amount: 99.9,
      date: '2026-11-21',
      description: 'Feira',
    })

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ amount: 99.9, date: '2026-11-21', description: 'Feira' })
  })

  it('a edição também valida os campos e o tipo da categoria', async () => {
    const { body } = await api.create('user-a', market)
    expect((await api.update('user-a', body.id, { ...market, amount: 0 })).status).toBe(400)
    expect((await api.update('user-a', body.id, { ...market, type: 'ENTRADA' })).status).toBe(400)
  })

  it('editar a transação de um aporte atualiza o valor e a data do aporte (RN28.4)', async () => {
    const transaction = seedGoalTransaction({ type: 'SAIDA', amount: 600 })
    const response = await api.update('user-a', transaction.id, {
      type: 'SAIDA',
      amount: 750,
      description: 'Aporte: Viagem',
      date: '2026-11-12',
      categoryId: 'cat-metas-reserva',
    })

    expect(response.status).toBe(200)
    expect(data.goalContribution[0]).toMatchObject({ amount: 750, date: day('2026-11-12') })
  })

  it('editar a de um resgate mantém o valor do aporte negativo', async () => {
    const transaction = seedGoalTransaction({ type: 'ENTRADA', amount: 200 })
    await api.update('user-a', transaction.id, {
      type: 'ENTRADA',
      amount: 250,
      description: 'Resgate: Viagem',
      date: '2026-11-10',
      categoryId: 'cat-metas-reserva',
    })
    expect(data.goalContribution[0].amount).toBe(-250)
  })

  it('a transação de meta não muda de tipo nem sai de "Metas/Reserva"', async () => {
    const transaction = seedGoalTransaction({ type: 'SAIDA', amount: 600 })
    const changeType = await api.update('user-a', transaction.id, {
      type: 'ENTRADA',
      amount: 600,
      description: 'Aporte: Viagem',
      date: '2026-11-10',
      categoryId: 'cat-metas-reserva',
    })
    const changeCategory = await api.update('user-a', transaction.id, {
      ...market,
      amount: 600,
    })

    expect(changeType.status).toBe(400)
    for (const response of [changeType, changeCategory]) {
      expect(response.status).toBe(400)
      expect(response.body.error.details[0].message).toBe(
        'Transação de meta: o tipo e a categoria não mudam.',
      )
    }
    expect(data.transaction[0]).toMatchObject({ type: 'SAIDA', categoryId: 'cat-metas-reserva' })
    expect(data.goalContribution[0].amount).toBe(600)
  })
})

describe('DELETE /api/transactions/:id', () => {
  it('exclui → 204 e some', async () => {
    const { body } = await api.create('user-a', market)
    expect((await api.remove('user-a', body.id)).status).toBe(204)
    expect((await api.get('user-a', body.id)).status).toBe(404)
  })

  it('apaga o aporte ligado (RN22.3)', async () => {
    const transaction = seedGoalTransaction({ type: 'SAIDA', amount: 600 })
    await api.remove('user-a', transaction.id)
    expect(data.goalContribution).toHaveLength(0)
  })

  it('a conta paga com ela volta para Pendente (RN22.4)', async () => {
    const { body } = await api.create('user-a', market)
    data.bill.push({
      id: 'bill-1',
      userId: 'user-a',
      paidAt: day('2026-11-20'),
      transactionId: body.id,
    })

    await api.remove('user-a', body.id)
    expect(data.bill[0]).toMatchObject({ paidAt: null, transactionId: null })
  })
})

describe('isolamento entre usuários (RN30.2)', () => {
  it('o usuário B não lê, não edita e não exclui a transação do A: 404', async () => {
    const { body } = await api.create('user-a', market)
    const missing = await api.get('user-b', 'nao-existe')

    const responses = [
      await api.get('user-b', body.id),
      await api.update('user-b', body.id, { ...market, amount: 1 }),
      await api.remove('user-b', body.id),
    ]
    for (const response of responses) {
      expect(response.status).toBe(404)
      expect(response.body).toEqual(missing.body)
    }
    expect(data.transaction[0]).toMatchObject({ amount: 150.5, userId: 'user-a' })
  })

  it('sem token → 401', async () => {
    expect((await request(app).post('/api/transactions').send(market)).status).toBe(401)
  })
})
