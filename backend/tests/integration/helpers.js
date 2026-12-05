import request from 'supertest'
import app from '../../src/app.js'

let counter = 0

/**
 * Cria um usuário de teste pela própria API e devolve o usuário, o token e um cliente
 * que já manda o token em todas as chamadas.
 * @param {{ name?: string, email?: string, password?: string }} [data]
 */
export async function createTestUser(data = {}) {
  counter += 1
  const body = {
    name: `Usuário ${counter}`,
    email: `usuario${counter}-${Date.now()}@teste.finova`,
    password: 'senha1234',
    ...data,
  }
  const response = await request(app).post('/api/auth/register').send(body)
  if (response.status !== 201) {
    throw new Error(`Não foi possível criar o usuário de teste: ${JSON.stringify(response.body)}`)
  }
  const { user, token } = response.body
  return { user, token, password: body.password, api: authedClient(token) }
}

/** Cliente da API com `Authorization: Bearer <token>` em toda chamada. */
export function authedClient(token) {
  const auth = (req) => req.set('Authorization', `Bearer ${token}`)
  return {
    get: (url) => auth(request(app).get(url)),
    post: (url, body) => auth(request(app).post(url)).send(body),
    put: (url, body) => auth(request(app).put(url)).send(body),
    patch: (url, body) => auth(request(app).patch(url)).send(body),
    delete: (url) => auth(request(app).delete(url)),
  }
}

/** Cliente sem token, para as rotas públicas. */
export const anonymous = () => request(app)

/** "AAAA-MM-DD" → Date como a coluna @db.Date guarda. */
export const day = (iso) => new Date(`${iso}T00:00:00.000Z`)
