import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeSession } from '../auth/session.js'

// Com VITE_USE_MOCK=false, o authService chama a API (INT02)
let authService
let fetchMock
beforeEach(async () => {
  vi.stubEnv('VITE_USE_MOCK', 'false')
  vi.resetModules()
  ;({ authService } = await import('./authService.js'))
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const reply = (status, body) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }))
const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1)
  return { url, ...init, body: init.body && JSON.parse(init.body) }
}

const user = {
  id: 'u1',
  name: 'Ana',
  email: 'ana@exemplo.com',
  phone: '',
  city: '',
  createdAt: null,
}

describe('authService com a API', () => {
  it('cadastro usa POST /auth/register sem token e devolve a sessão', async () => {
    writeSession({ user, token: 'antigo' })
    reply(201, { user, token: 'jwt' })

    await expect(
      authService.register({ name: 'Ana', email: 'ana@exemplo.com', password: '12345678' }),
    ).resolves.toEqual({ user, token: 'jwt' })
    const call = lastCall()
    expect(call.url).toMatch(/\/auth\/register$/)
    expect(call.method).toBe('POST')
    expect(call.body).toEqual({ name: 'Ana', email: 'ana@exemplo.com', password: '12345678' })
    expect(call.headers.Authorization).toBeUndefined()
  })

  it('e-mail já usado vira erro no campo do formulário', async () => {
    reply(409, {
      error: {
        code: 'EMAIL_IN_USE',
        message: 'Este e-mail já está cadastrado.',
        details: [{ field: 'email', message: 'Este e-mail já está cadastrado.' }],
      },
    })
    await expect(authService.register({})).rejects.toMatchObject({
      status: 409,
      fields: { email: 'Este e-mail já está cadastrado.' },
    })
  })

  it('login usa POST /auth/login; dados errados dão 401 com mensagem genérica', async () => {
    reply(200, { user, token: 'jwt' })
    await expect(authService.login({ email: 'ana@exemplo.com', password: 'x' })).resolves.toEqual({
      user,
      token: 'jwt',
    })
    expect(lastCall().url).toMatch(/\/auth\/login$/)

    reply(401, { error: { code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha incorretos.' } })
    await expect(
      authService.login({ email: 'ana@exemplo.com', password: 'y' }),
    ).rejects.toMatchObject({ status: 401, message: 'E-mail ou senha incorretos.' })
  })

  it('me usa GET /auth/me com o token e devolve só o usuário', async () => {
    writeSession({ user, token: 'jwt' })
    reply(200, { user: { ...user, name: 'Ana Souza' } })
    await expect(authService.me()).resolves.toMatchObject({ name: 'Ana Souza' })
    expect(lastCall().headers.Authorization).toBe('Bearer jwt')
  })

  it('perfil usa PUT /auth/me e devolve só o usuário; senha usa PUT /auth/password', async () => {
    writeSession({ user, token: 'jwt' })
    reply(200, { user: { ...user, city: 'Bagé, RS' } })
    const input = { name: 'Ana', email: 'ana@exemplo.com', phone: '', city: 'Bagé, RS' }
    await expect(authService.updateProfile(input)).resolves.toMatchObject({ city: 'Bagé, RS' })
    expect(lastCall()).toMatchObject({ method: 'PUT', body: input })
    expect(lastCall().url).toMatch(/\/auth\/me$/)

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    const passwords = { currentPassword: 'senha1234', newPassword: 'nova-senha-1' }
    await authService.changePassword(passwords)
    expect(lastCall()).toMatchObject({ method: 'PUT', body: passwords })
    expect(lastCall().url).toMatch(/\/auth\/password$/)
  })

  it('o que o backend ainda não tem continua no simulado (503 com a API ligada)', async () => {
    await expect(
      authService.requestPasswordReset({ email: 'ana@exemplo.com' }),
    ).rejects.toMatchObject({ status: 503 })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
