import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from './app.js'
import { signToken } from './lib/token.js'
import { validateBudgetItems, validateMonthParam } from './validators/budgetValidator.js'

// As rotas com o banco real estão em tests/integration/budgets.test.js; aqui, a validação.
const detailsOf = (fn) => {
  try {
    fn()
  } catch (error) {
    return error.details
  }
  return []
}

describe('validateBudgetItems (RN23.1, RN23.2)', () => {
  it('limite > 0 e uma vez por categoria; o erro vem com o id da categoria', () => {
    expect(
      validateBudgetItems({
        items: [
          { categoryId: 'cat-a', limit: 1500.005 },
          { categoryId: 'cat-l', limit: '300' },
        ],
      }),
    ).toEqual([
      { categoryId: 'cat-a', limit: 1500.01 },
      { categoryId: 'cat-l', limit: 300 },
    ])
    expect(
      detailsOf(() =>
        validateBudgetItems({
          items: [
            { categoryId: 'cat-a', limit: 0 },
            { categoryId: 'cat-l', limit: 100 },
            { categoryId: 'cat-l', limit: 200 },
            { limit: 50 },
          ],
        }),
      ),
    ).toEqual([
      { field: 'cat-a', message: 'Informe um limite maior que zero.' },
      { field: 'cat-l', message: 'Esta categoria já tem limite neste mês.' },
      { field: 'items[3]', message: 'Escolha a categoria.' },
    ])
  })

  it('lista vazia é aceita (remove todos os limites); sem "items" → erro', () => {
    expect(validateBudgetItems({ items: [] })).toEqual([])
    expect(detailsOf(() => validateBudgetItems({}))[0].field).toBe('items')
  })

  it('mês do caminho em AAAA-MM', () => {
    expect(validateMonthParam('2026-12')).toBe('2026-12')
    expect(detailsOf(() => validateMonthParam('2026-13'))[0].field).toBe('month')
  })
})

describe('rotas de orçamento', () => {
  it('mês ou corpo inválido → 400 antes de ir ao banco; sem token → 401', async () => {
    const auth = { Authorization: `Bearer ${signToken('user-a')}` }
    expect((await request(app).get('/api/budgets?month=13').set(auth)).status).toBe(400)
    expect(
      (await request(app).put('/api/budgets/2026-13').set(auth).send({ items: [] })).status,
    ).toBe(400)
    expect((await request(app).put('/api/budgets/2026-12').set(auth).send({})).status).toBe(400)
    expect((await request(app).get('/api/budgets')).status).toBe(401)
  })
})
