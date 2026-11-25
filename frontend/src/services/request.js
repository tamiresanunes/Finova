import { readSession } from '../auth/session.js'
import { getMockOptions, loadDb, saveDb } from '../mocks/db.js'

/** `VITE_USE_MOCK=false` desliga os dados simulados (a API real é ligada na M7). */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const MOCK_DELAY_MS = import.meta.env.MODE === 'test' ? 0 : 300

/** Erro no mesmo formato que a API devolve: status HTTP, mensagem e erros por campo. */
export class ApiError extends Error {
  /**
   * @param {number} status
   * @param {string} message
   * @param {Record<string, string>} [fields] mensagem de erro de cada campo inválido
   */
  constructor(status, message, fields) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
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
  if (!USE_MOCK) throw new ApiError(503, 'A conexão com a API ainda não foi feita.')

  await wait(MOCK_DELAY_MS)
  if (getMockOptions().failRequests) {
    throw new ApiError(500, 'Não foi possível concluir a operação. Tente novamente.')
  }

  const db = loadDb()
  const context = { db }

  if (auth) {
    const token = readSession()?.token
    const user = db.users.find((candidate) => mockToken(candidate.id) === token)
    if (!user) throw new ApiError(401, 'Sua sessão expirou. Entre novamente.')
    context.user = user
    context.data = db.userData[user.id]
  }

  const result = handler(context)
  saveDb(db)
  return result === undefined ? undefined : JSON.parse(JSON.stringify(result))
}
