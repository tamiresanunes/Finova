import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeSession } from '../auth/session.js'

describe('budgetService e billService com a API', () => {
  let services
  let fetchMock
  beforeEach(async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    vi.resetModules()
    services = await import('./index.js')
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
    const { pathname, search } = new URL(url)
    return {
      route: `${init.method} ${pathname.replace(/^.*\/api/, '')}${search}`,
      body: init.body && JSON.parse(init.body),
    }
  }

  it('orçamento: GET ?month, PUT /budgets/:month com os limites e copy-previous', async () => {
    const { budgetService } = services
    await budgetService.get('2026-12')
    expect(lastCall().route).toBe('GET /budgets?month=2026-12')

    const items = [{ categoryId: 'cat-lazer', limit: 300 }]
    await budgetService.save('2026-12', items)
    expect(lastCall()).toEqual({ route: 'PUT /budgets/2026-12', body: { items } })

    await budgetService.copyPrevious('2026-12')
    expect(lastCall().route).toBe('POST /budgets/2026-12/copy-previous')
  })

  it('contas: lista, resumo, cadastro, edição, exclusão e pagamento', async () => {
    const { billService } = services
    await billService.list()
    expect(lastCall().route).toBe('GET /bills')
    await billService.list({ type: 'RECEBER' })
    expect(lastCall().route).toBe('GET /bills?type=RECEBER')
    await billService.summary()
    expect(lastCall().route).toBe('GET /bills/summary')

    const input = {
      type: 'PAGAR',
      description: 'Internet',
      amount: 99.9,
      dueDate: '2026-12-10',
      categoryId: 'cat-moradia',
      recurring: true,
    }
    await billService.create(input)
    expect(lastCall()).toEqual({ route: 'POST /bills', body: input })
    await billService.update('b1', input)
    expect(lastCall().route).toBe('PUT /bills/b1')

    await billService.pay('b1', { paidAt: '2026-12-04', amount: 99.9 })
    expect(lastCall()).toEqual({
      route: 'POST /bills/b1/pay',
      body: { paidAt: '2026-12-04', amount: 99.9 },
    })

    fetchMock.mockImplementation(async () => new Response(null, { status: 204 }))
    await billService.remove('b1')
    expect(lastCall().route).toBe('DELETE /bills/b1')
  })

  it('conta já paga: o 409 da API chega com a mensagem', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: { code: 'BILL_ALREADY_PAID', message: 'Esta conta já foi paga.' },
        }),
        { status: 409 },
      ),
    )
    await expect(
      services.billService.pay('b1', { paidAt: '2026-12-04', amount: 10 }),
    ).rejects.toMatchObject({ status: 409, code: 'BILL_ALREADY_PAID' })
  })
})
