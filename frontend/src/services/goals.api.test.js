import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeSession } from '../auth/session.js'

describe('goalService com a API', () => {
  let goalService
  let fetchMock
  beforeEach(async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    vi.resetModules()
    ;({ goalService } = await import('./index.js'))
    fetchMock = vi.fn(async () => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    writeSession({ user: { id: 'u1' }, token: 'jwt' })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  const lastCall = () => {
    const [url, init] = fetchMock.mock.calls.at(-1)
    const { pathname } = new URL(url)
    return {
      route: `${init.method} ${pathname.replace(/^.*\/api/, '')}`,
      body: init.body && JSON.parse(init.body),
    }
  }

  it('metas usam /goals e aportes usam /goals/:id/contributions', async () => {
    await goalService.list()
    expect(lastCall().route).toBe('GET /goals')

    const input = { name: 'Viagem', targetAmount: 3000, deadline: '2027-06-30' }
    await goalService.create({ ...input, initialAmount: 100 })
    expect(lastCall()).toEqual({
      route: 'POST /goals',
      body: { ...input, initialAmount: 100 },
    })
    await goalService.update('g1', input)
    expect(lastCall().route).toBe('PUT /goals/g1')

    await goalService.listContributions('g1')
    expect(lastCall().route).toBe('GET /goals/g1/contributions')
    const contribution = { kind: 'APORTE', amount: 50, date: '2026-12-04', source: 'TRANSACAO' }
    await goalService.addContribution('g1', contribution)
    expect(lastCall()).toEqual({ route: 'POST /goals/g1/contributions', body: contribution })

    fetchMock.mockImplementation(async () => new Response(null, { status: 204 }))
    await goalService.removeContribution('g1', 'c1')
    expect(lastCall().route).toBe('DELETE /goals/g1/contributions/c1')
    await goalService.remove('g1')
    expect(lastCall().route).toBe('DELETE /goals/g1')
  })

  it('resgate maior que o acumulado: o erro da API vem no campo do valor', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Verifique os campos destacados.',
            details: [
              { field: 'amount', message: 'O resgate não pode passar do valor acumulado.' },
            ],
          },
        }),
        { status: 400 },
      ),
    )
    await expect(
      goalService.addContribution('g1', {
        kind: 'RESGATE',
        amount: 999,
        date: '2026-12-04',
        source: 'MANUAL',
      }),
    ).rejects.toMatchObject({
      status: 400,
      fields: { amount: 'O resgate não pode passar do valor acumulado.' },
    })
  })
})
