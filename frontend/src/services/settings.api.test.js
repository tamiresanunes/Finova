import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeSession } from '../auth/session.js'

describe('settingsService com a API', () => {
  let services
  let fetchMock
  beforeEach(async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    vi.resetModules()
    services = await import('./index.js')
    fetchMock = vi.fn(async () => new Response('{"hideBalances":true}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    writeSession({ user: { id: 'u1' }, token: 'jwt' })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  const lastCall = () => {
    const [url, init] = fetchMock.mock.calls.at(-1)
    return {
      path: new URL(url).pathname.replace(/^.*\/api/, ''),
      method: init.method,
      body: init.body && JSON.parse(init.body),
    }
  }

  it('lê com GET /settings e salva só a chave mudada com PATCH /settings', async () => {
    expect(await services.settingsService.get()).toEqual({ hideBalances: true })
    expect(lastCall()).toMatchObject({ path: '/settings', method: 'GET' })

    await services.settingsService.update({ hideBalances: true })
    expect(lastCall()).toEqual({
      path: '/settings',
      method: 'PATCH',
      body: { hideBalances: true },
    })
  })
})
