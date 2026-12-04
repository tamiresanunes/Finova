import { readSession } from '../auth/session.js'
import { getMockOptions, loadDb, saveDb } from '../mocks/db.js'
import { ApiError } from './errors.js'
import { notifySessionExpired } from './http.js'

export { ApiError } from './errors.js'

/**
 * `VITE_USE_MOCK=false` troca os serviços simulados pelos da API real (src/services/http.js).
 * Cada serviço passa para a API na sua issue de integração (INT02 a INT07); enquanto isso,
 * o simulado responde 503 com o modo da API ligado.
 */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const MOCK_DELAY_MS = import.meta.env.MODE === 'test' ? 0 : 300

/** Código do erro de um método que ainda não passou para a API (com `VITE_USE_MOCK=false`). */
export const NOT_INTEGRATED = 'NOT_INTEGRATED'

/**
 * Escolhe a implementação de um serviço: a simulada ou a da API, com os mesmos métodos.
 * Um método que a API ainda não tem continua no simulado (que, com a API ligada, responde 503).
 * @template T
 * @param {T} mock
 * @param {Partial<T>} [api]
 * @returns {T}
 */
export function selectService(mock, api = {}, useMock = USE_MOCK) {
  return useMock ? mock : { ...mock, ...api }
}

/** Lança 400 se algum campo tiver erro. */
export function assertValid(fields) {
  if (Object.keys(fields).length > 0)
    throw new ApiError(400, 'Verifique os campos destacados.', fields)
}

export function notFound(what) {
  return new ApiError(404, `${what} não encontrado(a).`)
}

/** Arredonda para centavos. */
export const toMoney = (value) => Math.round(Number(value) * 100) / 100

export const mockToken = (userId) => `mock-token-${userId}`

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Executa uma operação no banco simulado como se fosse uma chamada à API:
 * espera ~300 ms, pode falhar de propósito, confere a sessão e só salva se tudo der certo.
 *
 * @template T
 * @param {(context: { db: object, user?: object, data?: object }) => T} handler
 * @param {{ auth?: boolean }} [options] `auth: false` para rotas públicas (login e cadastro)
 * @returns {Promise<T>} cópia do resultado (alterá-la não muda o banco)
 */
export async function mockRequest(handler, { auth = true } = {}) {
  if (!USE_MOCK) {
    throw new ApiError(503, 'A conexão com a API ainda não foi feita.', undefined, {
      code: NOT_INTEGRATED,
    })
  }

  await wait(MOCK_DELAY_MS)
  if (getMockOptions().failRequests) {
    throw new ApiError(500, 'Não foi possível concluir a operação. Tente novamente.')
  }

  const db = loadDb()
  const context = { db }

  if (auth) {
    const token = readSession()?.token
    const user = db.users.find((candidate) => mockToken(candidate.id) === token)
    if (!user) {
      const error = new ApiError(401, 'Sua sessão expirou. Entre novamente.')
      notifySessionExpired(error)
      throw error
    }
    context.user = user
    context.data = db.userData[user.id]
  }

  const result = handler(context)
  saveDb(db)
  return result === undefined ? undefined : JSON.parse(JSON.stringify(result))
}
