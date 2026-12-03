import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { signToken } from './lib/token.js'

// Banco simulado em memória com o que a API de categorias usa (where com igualdade, OR e NOT).
// Os testes com o PostgreSQL de verdade entram na BE08.
const db = { category: [], transaction: [], bill: [], budget: [] }

vi.mock('./lib/prisma.js', () => {
  const matches =
    (where = {}) =>
    (row) =>
      Object.entries(where).every(([key, value]) => {
        if (value === undefined) return true
        if (key === 'OR') return value.some((option) => matches(option)(row))
        if (key === 'NOT') return !matches(value)(row)
        return row[key] === value
      })
  const pick = (row, select) =>
    select ? Object.fromEntries(Object.keys(select).map((key) => [key, row[key]])) : row
  const model = (name) => ({
    findMany: async ({ where, select } = {}) =>
      db[name].filter(matches(where)).map((r) => pick(r, select)),
    findFirst: async ({ where }) => db[name].find(matches(where)) ?? null,
    count: async ({ where }) => db[name].filter(matches(where)).length,
    create: async ({ data, select }) => {
      const row = {
        id: `${name}-${db[name].length + 1}`,
        isDefault: false,
        isSystem: false,
        ...data,
      }
      db[name].push(row)
      return pick(row, select)
    },
    update: async ({ where, data, select }) => {
      const row = db[name].find(matches(where))
      Object.assign(row, data)
      return pick(row, select)
    },
    delete: async ({ where }) => {
      db[name] = db[name].filter((row) => !matches(where)(row))
    },
  })
  return {
    prisma: {
      category: model('category'),
      transaction: model('transaction'),
      bill: model('bill'),
      budget: model('budget'),
    },
  }
})

const { default: app } = await import('./app.js')

const as = (userId) => ({ Authorization: `Bearer ${signToken(userId)}` })
const api = {
  list: (user, query = '') => request(app).get(`/api/categories${query}`).set(as(user)),
  create: (user, body) => request(app).post('/api/categories').set(as(user)).send(body),
  update: (user, id, body) => request(app).put(`/api/categories/${id}`).set(as(user)).send(body),
  remove: (user, id) => request(app).delete(`/api/categories/${id}`).set(as(user)),
}

const defaults = [
  {
    id: 'cat-salario',
    name: 'Salário',
    type: 'ENTRADA',
    color: '#059669',
    isDefault: true,
    isSystem: false,
    userId: null,
  },
  {
    id: 'cat-moradia',
    name: 'Moradia',
    type: 'SAIDA',
    color: '#4f46e5',
    isDefault: true,
    isSystem: false,
    userId: null,
  },
  {
    id: 'cat-alimentacao',
    name: 'Alimentação',
    type: 'SAIDA',
    color: '#f59e0b',
    isDefault: true,
    isSystem: false,
    userId: null,
  },
  {
    id: 'cat-metas-reserva',
    name: 'Metas/Reserva',
    type: null,
    color: '#818cf8',
    isDefault: true,
    isSystem: true,
    userId: null,
  },
]
const pets = { name: 'Pets', type: 'SAIDA', color: '#ec4899' }

beforeEach(() => {
  db.category = defaults.map((c) => ({ ...c }))
  db.transaction = []
  db.bill = []
  db.budget = []
})

describe('GET /api/categories', () => {
  it('traz as padrão, a do sistema e as do usuário, em ordem alfabética e sem o userId', async () => {
    await api.create('user-a', pets)
    const response = await api.list('user-a')

    expect(response.status).toBe(200)
    expect(response.body.map((c) => c.name)).toEqual([
      'Alimentação',
      'Metas/Reserva',
      'Moradia',
      'Pets',
      'Salário',
    ])
    expect(response.body[0]).toEqual({
      id: 'cat-alimentacao',
      name: 'Alimentação',
      type: 'SAIDA',
      color: '#f59e0b',
      isDefault: true,
      isSystem: false,
    })
  })

  it('?type= filtra pelo tipo (sem "Metas/Reserva") e tipo inválido → 400', async () => {
    const income = await api.list('user-a', '?type=ENTRADA')
    expect(income.body.map((c) => c.name)).toEqual(['Salário'])

    const invalid = await api.list('user-a', '?type=OUTRO')
    expect(invalid.status).toBe(400)
    expect(invalid.body.error.details).toEqual([
      { field: 'type', message: 'Use ENTRADA ou SAIDA.' },
    ])
  })

  it('sem token → 401', async () => {
    expect((await request(app).get('/api/categories')).status).toBe(401)
  })
})

describe('POST /api/categories', () => {
  it('cria a categoria do usuário → 201', async () => {
    const response = await api.create('user-a', { ...pets, name: '  Pets ', color: '#EC4899' })

    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({
      name: 'Pets',
      type: 'SAIDA',
      color: '#ec4899',
      isDefault: false,
      isSystem: false,
    })
    expect(db.category.at(-1).userId).toBe('user-a')
  })

  it('dados inválidos → 400 com o erro de cada campo', async () => {
    const response = await api.create('user-a', { name: '', type: 'OUTRO', color: 'rosa' })

    expect(response.status).toBe(400)
    expect(response.body.error.details.map((d) => d.field)).toEqual(['name', 'type', 'color'])
  })

  it('nome repetido no mesmo tipo → 409, sem diferenciar maiúsculas e acentos', async () => {
    await api.create('user-a', pets)
    for (const name of ['pets', 'MORADIA', 'alimentacao']) {
      const response = await api.create('user-a', { ...pets, name })
      expect(response.status).toBe(409)
      expect(response.body.error.code).toBe('CATEGORY_EXISTS')
    }
  })

  it('o mesmo nome em outro tipo, ou de outro usuário, é permitido', async () => {
    await api.create('user-a', pets)
    expect((await api.create('user-a', { ...pets, type: 'ENTRADA' })).status).toBe(201)
    expect((await api.create('user-b', pets)).status).toBe(201)
  })
})

describe('PUT /api/categories/:id', () => {
  it('muda nome e cor; o tipo não muda', async () => {
    const { body } = await api.create('user-a', pets)
    const response = await api.update('user-a', body.id, {
      name: 'Animais',
      color: '#8b5cf6',
      type: 'ENTRADA',
    })

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ name: 'Animais', color: '#8b5cf6', type: 'SAIDA' })
  })

  it('pode manter o próprio nome, mas não usar o de outra categoria do tipo', async () => {
    const { body } = await api.create('user-a', pets)
    expect((await api.update('user-a', body.id, { name: 'Pets', color: '#14b8a6' })).status).toBe(
      200,
    )
    expect(
      (await api.update('user-a', body.id, { name: 'Moradia', color: '#14b8a6' })).status,
    ).toBe(409)
  })

  it('categoria padrão ou do sistema → 403', async () => {
    for (const id of ['cat-moradia', 'cat-metas-reserva']) {
      const response = await api.update('user-a', id, { name: 'Casa', color: '#4f46e5' })
      expect(response.status).toBe(403)
      expect(response.body.error.code).toBe('FORBIDDEN')
    }
  })
})

describe('DELETE /api/categories/:id', () => {
  it('exclui a categoria do usuário → 204', async () => {
    const { body } = await api.create('user-a', pets)
    expect((await api.remove('user-a', body.id)).status).toBe(204)
    expect(db.category.some((c) => c.id === body.id)).toBe(false)
  })

  it('categoria padrão ou do sistema → 403', async () => {
    expect((await api.remove('user-a', 'cat-alimentacao')).status).toBe(403)
    expect((await api.remove('user-a', 'cat-metas-reserva')).status).toBe(403)
  })

  it('categoria em uso → 409 dizendo quantos itens a usam, e ela continua', async () => {
    const { body } = await api.create('user-a', pets)
    db.transaction.push({ id: 't1', categoryId: body.id }, { id: 't2', categoryId: body.id })
    db.bill.push({ id: 'b1', categoryId: body.id })

    const response = await api.remove('user-a', body.id)
    expect(response.status).toBe(409)
    expect(response.body.error).toMatchObject({
      code: 'CATEGORY_IN_USE',
      message: 'Esta categoria é usada em 3 itens.',
    })
    expect(db.category.some((c) => c.id === body.id)).toBe(true)
  })
})

describe('isolamento entre usuários (RN30.2)', () => {
  it('o usuário B não vê, não edita e não exclui as categorias do A: 404', async () => {
    const { body } = await api.create('user-a', pets)

    expect((await api.list('user-b')).body.some((c) => c.id === body.id)).toBe(false)
    const edit = await api.update('user-b', body.id, { name: 'Invadida', color: '#000000' })
    const remove = await api.remove('user-b', body.id)
    const missing = await api.remove('user-b', 'nao-existe')

    for (const response of [edit, remove]) {
      expect(response.status).toBe(404)
      expect(response.body).toEqual(missing.body)
    }
    expect(db.category.find((c) => c.id === body.id)).toMatchObject({
      name: 'Pets',
      userId: 'user-a',
    })
  })
})
