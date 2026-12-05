import { readSession } from '../auth/session.js'
import { ApiError, apiErrorFromResponse } from './errors.js'

/** Endereço da API, sem barra no fim (ex.: http://localhost:3333/api). */
export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3333/api').replace(
  /\/+$/,
  '',
)

export const REQUEST_TIMEOUT_MS = 15_000

// Quem trata a sessão expirada (o AuthProvider registra a dele ao montar)
let sessionExpiredHandler = () => {}

/**
 * Define o que fazer quando a API responde 401 numa rota com login: sair da conta e voltar
 * para o login (RN30.3). Devolve uma função que desfaz o registro.
 * @param {(error: ApiError) => void} handler
 */
export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = handler
  return () => {
    if (sessionExpiredHandler === handler) sessionExpiredHandler = () => {}
  }
}

/** Avisa que a sessão acabou (usado aqui e pelo banco simulado, para os dois agirem igual). */
export function notifySessionExpired(error) {
  sessionExpiredHandler(error)
}

/** { from: '2026-11-01', categoryIds: ['a', 'b'], q: undefined } → "?from=2026-11-01&categoryIds=a&categoryIds=b" */
function toQueryString(query = {}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    for (const item of [value].flat()) params.append(key, String(item))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

async function readJson(response) {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/**
 * Chamada à API: envia e recebe JSON, manda o token de login e transforma qualquer falha num
 * ApiError (mesmo formato do banco simulado, então as telas não mudam).
 *
 * @param {string} path caminho a partir de /api, ex.: "/transactions"
 * @param {{
 *   method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown,
 *   query?: Record<string, unknown>, auth?: boolean, timeout?: number, signal?: AbortSignal,
 * }} [options] `auth: false` nas rotas públicas (login e cadastro): elas não mandam token e
 *   um 401 delas (senha errada) não encerra a sessão. `signal` cancela a chamada (ex.: a busca
 *   anterior, quando a pessoa continua digitando): ela falha com `code: 'ABORTED'`
 * @returns {Promise<any>} o corpo da resposta, ou `undefined` em 204
 */
export async function http(
  path,
  { method = 'GET', body, query, auth = true, timeout = REQUEST_TIMEOUT_MS, signal } = {},
) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = auth ? readSession()?.token : null
  if (token) headers.Authorization = `Bearer ${token}`

  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeout)
  const cancel = () => controller.abort()
  if (signal?.aborted) cancel()
  signal?.addEventListener('abort', cancel)
  let response
  try {
    response = await fetch(`${API_URL}${path}${toQueryString(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError' && !timedOut) {
      throw new ApiError(0, 'A requisição foi cancelada.', undefined, { code: 'ABORTED' })
    }
    if (error?.name === 'AbortError') {
      throw new ApiError(
        0,
        'O servidor demorou demais para responder. Verifique sua conexão e tente novamente.',
        undefined,
        { code: 'TIMEOUT' },
      )
    }
    throw new ApiError(
      0,
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
      undefined,
      { code: 'NETWORK_ERROR' },
    )
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }

  if (response.status === 204) return undefined
  const data = await readJson(response)
  if (response.ok) return data

  const error = apiErrorFromResponse(response.status, data)
  // Token ausente, inválido ou expirado numa rota com login: a sessão acabou
  if (response.status === 401 && auth) notifySessionExpired(error)
  throw error
}

/** Atalhos: api.get('/goals'), api.post('/goals', dados)... */
export const api = {
  get: (path, options) => http(path, { ...options, method: 'GET' }),
  post: (path, body, options) => http(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => http(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => http(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => http(path, { ...options, method: 'DELETE' }),
}
