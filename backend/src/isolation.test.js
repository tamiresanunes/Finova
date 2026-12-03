import express, { Router } from 'express'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import app from './app.js'
import { findOwned } from './lib/ownership.js'
import { signToken } from './lib/token.js'
import { errorHandler } from './middlewares/errorHandler.js'
import { requireAuth } from './middlewares/requireAuth.js'

const SECRET = 'segredo-so-para-os-testes'

// Recurso de exemplo, montado como as áreas da API serão: requireAuth na frente,
// listagem filtrada por userId e findOwned antes de ler, editar ou excluir.
// As áreas reais (categorias, transações...) repetem estes testes com as próprias rotas.
let notes
const noteModel = {
  findFirst: async ({ where }) =>
    notes.find((n) => n.id === where.id && n.userId === where.userId) ?? null,
}

const noteRoutes = Router()
noteRoutes.get('/', (req, res) => res.json(notes.filter((n) => n.userId === req.userId)))
noteRoutes.get('/:id', async (req, res) => {
  res.json(await findOwned(noteModel, req.params.id, req.userId, 'Anotação não encontrada.'))
})
noteRoutes.put('/:id', async (req, res) => {
  const note = await findOwned(noteModel, req.params.id, req.userId, 'Anotação não encontrada.')
  note.text = req.body.text
  res.json(note)
})
noteRoutes.delete('/:id', async (req, res) => {
  const note = await findOwned(noteModel, req.params.id, req.userId, 'Anotação não encontrada.')
  notes = notes.filter((n) => n !== note)
  res.status(204).end()
})

const testApp = express()
testApp.use(express.json())
testApp.use('/api/notes', requireAuth, noteRoutes)
testApp.use(errorHandler)

const tokenA = signToken('user-a')
const tokenB = signToken('user-b')
const as = (token) => ({ Authorization: `Bearer ${token}` })

beforeEach(() => {
  notes = [
    { id: 'note-a', userId: 'user-a', text: 'da Ana' },
    { id: 'note-b', userId: 'user-b', text: 'do Bruno' },
  ]
})

describe('isolamento de dados entre usuários (RN30.2)', () => {
  it('a listagem só traz os dados do próprio usuário', async () => {
    const ofA = await request(testApp).get('/api/notes').set(as(tokenA))
    const ofB = await request(testApp).get('/api/notes').set(as(tokenB))
    expect(ofA.body.map((n) => n.id)).toEqual(['note-a'])
    expect(ofB.body.map((n) => n.id)).toEqual(['note-b'])
  })

  it('o usuário A lê, edita e exclui o que é dele', async () => {
    expect((await request(testApp).get('/api/notes/note-a').set(as(tokenA))).status).toBe(200)
    const edited = await request(testApp)
      .put('/api/notes/note-a')
      .set(as(tokenA))
      .send({ text: 'editada' })
    expect(edited.body.text).toBe('editada')
    expect((await request(testApp).delete('/api/notes/note-a').set(as(tokenA))).status).toBe(204)
  })

  it('o usuário A não lê, não edita e não exclui os dados do B: 404, sem revelar que existem', async () => {
    const read = await request(testApp).get('/api/notes/note-b').set(as(tokenA))
    const edit = await request(testApp)
      .put('/api/notes/note-b')
      .set(as(tokenA))
      .send({ text: 'invadida' })
    const remove = await request(testApp).delete('/api/notes/note-b').set(as(tokenA))
    const missing = await request(testApp).get('/api/notes/nao-existe').set(as(tokenA))

    for (const response of [read, edit, remove]) {
      expect(response.status).toBe(404)
      // Mesma resposta de um registro que não existe
      expect(response.body).toEqual(missing.body)
    }
    expect(notes.find((n) => n.id === 'note-b')).toEqual({
      id: 'note-b',
      userId: 'user-b',
      text: 'do Bruno',
    })
  })

  it('o id do usuário vem só do token, não do corpo da requisição', async () => {
    const response = await request(testApp)
      .put('/api/notes/note-b')
      .set(as(tokenA))
      .send({ text: 'invadida', userId: 'user-b' })
    expect(response.status).toBe(404)
  })
})

describe('rotas protegidas', () => {
  it('sem token, com outro esquema ou com token malformado → 401 INVALID_TOKEN', async () => {
    const cases = [
      {},
      { Authorization: tokenA },
      { Authorization: `Basic ${tokenA}` },
      { Authorization: 'Bearer' },
      { Authorization: 'Bearer abc.def.ghi' },
    ]
    for (const headers of cases) {
      const response = await request(testApp).get('/api/notes').set(headers)
      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('INVALID_TOKEN')
    }
  })

  it('token sem assinatura (alg "none") ou de outro segredo → 401 INVALID_TOKEN', async () => {
    const unsigned = jwt.sign({}, null, { algorithm: 'none', subject: 'user-b' })
    const otherSecret = jwt.sign({}, 'outro-segredo', { subject: 'user-b' })
    for (const token of [unsigned, otherSecret]) {
      const response = await request(testApp).get('/api/notes').set(as(token))
      expect(response.body.error.code).toBe('INVALID_TOKEN')
    }
  })

  it('token sem usuário → 401 INVALID_TOKEN', async () => {
    const response = await request(testApp)
      .get('/api/notes')
      .set(as(jwt.sign({}, SECRET, { expiresIn: '1h' })))
    expect(response.body.error.code).toBe('INVALID_TOKEN')
  })

  it('token expirado → 401 TOKEN_EXPIRED, para o frontend voltar ao login (RN30.3)', async () => {
    const expired = jwt.sign({ exp: Math.floor(Date.now() / 1000) - 1 }, SECRET, {
      subject: 'user-a',
    })
    const response = await request(testApp).get('/api/notes').set(as(expired))
    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('TOKEN_EXPIRED')
  })
})

describe('rotas públicas', () => {
  it('health, cadastro e login não pedem token', async () => {
    expect((await request(app).get('/api/health')).status).toBe(200)
    // Sem dados: responde 400 da validação, não 401
    expect((await request(app).post('/api/auth/register')).status).toBe(400)
    expect((await request(app).post('/api/auth/login')).status).toBe(400)
  })

  it('endereço que não existe continua 404, mesmo sem token', async () => {
    expect((await request(app).get('/api/nao-existe')).status).toBe(404)
  })
})
