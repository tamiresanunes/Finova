import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeSession } from '../auth/session.js'

describe('reportService e insightService com a API', () => {
  let services
  let fetchMock
  beforeEach(async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    vi.resetModules()
    services = await import('./index.js')
    fetchMock = vi.fn(async () => new Response('[]', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    writeSession({ user: { id: 'u1' }, token: 'jwt' })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  const lastUrl = () => {
    const url = new URL(fetchMock.mock.calls.at(-1)[0])
    return {
      path: url.pathname.replace(/^.*\/api/, ''),
      params: Object.fromEntries(url.searchParams),
    }
  }

  it('relatório por categoria e comparação usam /reports', async () => {
    await services.reportService.categories({ from: '2026-07-01', to: '2026-12-31' })
    expect(lastUrl()).toEqual({
      path: '/reports/categories',
      params: { from: '2026-07-01', to: '2026-12-31' },
    })

    await services.reportService.compare(['2026-11', '2026-12'])
    expect(lastUrl()).toEqual({ path: '/reports/compare', params: { months: '2026-11,2026-12' } })
  })

  it('insights usam /insights com o mês e o limite', async () => {
    await services.insightService.list({ month: '2026-12', limit: 2 })
    expect(lastUrl()).toEqual({ path: '/insights', params: { month: '2026-12', limit: '2' } })
  })
})
