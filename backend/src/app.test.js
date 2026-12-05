import express from 'express'
import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import app from './app.js'
import { AppError } from './lib/errors.js'
import { originMatcher } from './lib/origins.js'
import { errorHandler } from './middlewares/errorHandler.js'

const FRONTEND_URL = 'http://localhost:5173'

describe('GET /api/health', () => {
  it('responde que a API está no ar', async () => {
    const response = await request(app).get('/api/health')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
  })

  it('não revela a tecnologia do servidor', async () => {
    const response = await request(app).get('/api/health')
    expect(response.headers['x-powered-by']).toBeUndefined()
  })
})

describe('CORS', () => {
  it('libera só o endereço do frontend', async () => {
    const response = await request(app).get('/api/health').set('Origin', FRONTEND_URL)
    expect(response.headers['access-control-allow-origin']).toBe(FRONTEND_URL)

    const other = await request(app).get('/api/health').set('Origin', 'https://outro-site.com')
    expect(other.headers['access-control-allow-origin']).not.toBe('https://outro-site.com')
  })
})

describe('originMatcher (FRONTEND_URL)', () => {
  it('produção: só o endereço exato, com ou sem barra no fim da configuração', () => {
    const allowed = originMatcher('https://finova.vercel.app/')
    expect(allowed('https://finova.vercel.app')).toBe(true)
    expect(allowed('https://finova.vercel.app.evil.com')).toBe(false)
    expect(allowed('http://finova.vercel.app')).toBe(false)
    expect(allowed(undefined)).toBe(false)
  })

  it('prévias: o * aceita um trecho sem pontos, e vários endereços vão por vírgula', () => {
    const allowed = originMatcher(
      'https://finova.vercel.app, https://finova-frontend-*-conta.vercel.app',
    )
    expect(allowed('https://finova-frontend-git-feature-55-conta.vercel.app')).toBe(true)
    expect(allowed('https://finova.vercel.app')).toBe(true)
    expect(allowed('https://finova-frontend-x.evil.com-conta.vercel.app')).toBe(false)
    expect(allowed('https://finova-frontend-abc-outra.vercel.app')).toBe(false)
  })
})

describe('erros no formato padrão', () => {
  it('rota que não existe responde 404', async () => {
    const response = await request(app).get('/api/nao-existe')
    expect(response.status).toBe(404)
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Rota não encontrada: GET /api/nao-existe',
        details: [],
      },
    })
  })

  it('JSON mal formado responde 400', async () => {
    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"nome":')
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('INVALID_JSON')
  })

  // App mínimo com rotas que falham, para testar o tratador de erros isolado
  const failingApp = express()
  failingApp.get('/esperado', () => {
    throw new AppError(409, 'CONFLICT', 'Já existe.', [{ field: 'name', message: 'Repetido.' }])
  })
  failingApp.get('/inesperado', () => {
    throw new Error('senha do banco: segredo')
  })
  failingApp.use(errorHandler)

  it('erro esperado usa o status, o código e os detalhes dados', async () => {
    const response = await request(failingApp).get('/esperado')
    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: 'Já existe.',
        details: [{ field: 'name', message: 'Repetido.' }],
      },
    })
  })

  it('erro inesperado vira 500 sem expor detalhes internos', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = await request(failingApp).get('/inesperado')

    expect(response.status).toBe(500)
    expect(response.body.error.code).toBe('INTERNAL_ERROR')
    expect(JSON.stringify(response.body)).not.toContain('segredo')
    expect(log).toHaveBeenCalled() // o detalhe fica só no log do servidor
    log.mockRestore()
  })
})
