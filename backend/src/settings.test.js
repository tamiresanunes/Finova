import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from './app.js'
import { signToken } from './lib/token.js'
import { DEFAULT_SETTINGS, validateSettingsChanges } from './validators/settingsValidator.js'

// As rotas com o banco real estão em tests/integration/settings.test.js; aqui, a validação.
const fieldsOf = (fn) => {
  try {
    fn()
  } catch (error) {
    return error.details.map((d) => d.field)
  }
  return []
}

describe('validateSettingsChanges', () => {
  it('aceita só chaves conhecidas com true ou false', () => {
    expect(validateSettingsChanges({ hideBalances: true })).toEqual({ hideBalances: true })
    expect(Object.keys(DEFAULT_SETTINGS)).toHaveLength(6)
    expect(fieldsOf(() => validateSettingsChanges({ hideBalances: 'sim', tema: true }))).toEqual([
      'hideBalances',
      'tema',
    ])
    expect(fieldsOf(() => validateSettingsChanges({}))).toEqual(['settings'])
    expect(fieldsOf(() => validateSettingsChanges([true]))).toEqual(['settings'])
  })
})

describe('rotas de configurações', () => {
  it('dados inválidos → 400 antes de ir ao banco; sem token → 401', async () => {
    const auth = { Authorization: `Bearer ${signToken('user-a')}` }
    expect((await request(app).patch('/api/settings').set(auth).send({ x: 1 })).status).toBe(400)
    expect((await request(app).get('/api/settings')).status).toBe(401)
  })
})
