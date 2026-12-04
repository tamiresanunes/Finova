import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeSession } from '../auth/session.js'
import { ApiError } from './errors.js'
import { API_URL, api, http, setSessionExpiredHandler } from './http.js'
import { selectService } from './request.js'

const jsonResponse = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

let fetchMock
beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  writeSession(null)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1)
  return { url, ...init }
}

describe('cliente HTTP (INT01)', () => {
  it('envia JSON para VITE_API_URL e devolve o corpo da resposta', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 'g1', name: 'Viagem' }))

    await expect(api.post('/goals', { name: 'Viagem' })).resolves.toEqual({
      id: 'g1',
      name: 'Viagem',
    })
    const call = lastCall()
    expect(call.url).toBe(`${API_URL}/goals`)
    expect(call.method).toBe('POST')
    expect(call.body).toBe('{"name":"Viagem"}')
    expect(call.headers['Content-Type']).toBe('application/json')
  })

  it('manda o token quando há sessão e não manda nas rotas públicas', async () => {
    writeSession({ user: { id: 'u1' }, token: 'abc' })
    fetchMock.mockImplementation(async () => jsonResponse(200, {}))

    await api.get('/goals')
    expect(lastCall().headers.Authorization).toBe('Bearer abc')
    await api.post('/auth/login', { email: 'a@b.com' }, { auth: false })
    expect(lastCall().headers.Authorization).toBeUndefined()
  })

  it('monta a query sem os filtros vazios e repete as listas', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, []))
    await http('/transactions', {
      query: { from: '2026-11-01', q: '', type: undefined, categoryIds: ['a', 'b'] },
    })
    expect(lastCall().url).toBe(
      `${API_URL}/transactions?from=2026-11-01&categoryIds=a&categoryIds=b`,
    )
  })

  it('204 devolve undefined', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(api.delete('/goals/g1')).resolves.toBeUndefined()
  })

  it('erro da API vira ApiError com code, message, details e os erros por campo', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Verifique os campos destacados.',
          details: [
            { field: 'amount', message: 'Informe um valor maior que zero.' },
            { field: 'amount', message: 'Segunda mensagem do mesmo campo.' },
            { field: 'date', message: 'Informe uma data válida.' },
          ],
        },
      }),
    )

    const error = await api.post('/transactions', {}).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Verifique os campos destacados.',
      fields: { amount: 'Informe um valor maior que zero.', date: 'Informe uma data válida.' },
    })
    expect(error.details).toHaveLength(3)
  })

  it('resposta sem o formato da API ganha mensagem genérica', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad Gateway</html>', { status: 502 }))
    const error = await api.get('/goals').catch((e) => e)
    expect(error).toMatchObject({ status: 502, code: 'ERROR', fields: undefined, details: [] })
    expect(error.message).toMatch(/Não foi possível concluir/)
  })

  it('401 numa rota com login chama o aviso central de sessão expirada', async () => {
    const handler = vi.fn()
    const unregister = setSessionExpiredHandler(handler)
    const body = { error: { code: 'TOKEN_EXPIRED', message: 'Sua sessão expirou.', details: [] } }
    fetchMock.mockImplementation(async () => jsonResponse(401, body))

    await expect(api.get('/goals')).rejects.toMatchObject({ status: 401, code: 'TOKEN_EXPIRED' })
    expect(handler).toHaveBeenCalledTimes(1)

    // Senha errada no login também é 401, mas não é sessão expirada
    await expect(api.post('/auth/login', {}, { auth: false })).rejects.toMatchObject({
      status: 401,
    })
    expect(handler).toHaveBeenCalledTimes(1)
    unregister()
  })

  it('sem conexão: mensagem amigável', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(api.get('/goals')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
      message: expect.stringMatching(/Não foi possível conectar/),
    })
  })

  it('tempo esgotado: cancela a chamada e avisa com mensagem amigável', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(
      (_url, { signal }) =>
        new Promise((_resolve, reject) =>
          signal.addEventListener('abort', () =>
            reject(new DOMException('The operation was aborted.', 'AbortError')),
          ),
        ),
    )

    const result = api.get('/goals', { timeout: 1000 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(1000)
    expect(await result).toMatchObject({
      status: 0,
      code: 'TIMEOUT',
      message: expect.stringMatching(/demorou demais/),
    })
  })
})

describe('selectService', () => {
  const mock = { list: () => 'mock', create: () => 'mock' }

  it('com o mock ligado, usa o simulado', () => {
    expect(selectService(mock, { list: () => 'api' }, true).list()).toBe('mock')
  })

  it('com a API ligada, usa a API e mantém o simulado no que ainda não foi integrado', () => {
    const service = selectService(mock, { list: () => 'api' }, false)
    expect(service.list()).toBe('api')
    expect(service.create()).toBe('mock')
  })
})
