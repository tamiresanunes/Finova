import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeSession } from '../auth/session.js'

// Com VITE_USE_MOCK=false, transações e categorias usam a API (INT03)
let services
let fetchMock
beforeEach(async () => {
  vi.stubEnv('VITE_USE_MOCK', 'false')
  vi.resetModules()
  services = await import('./index.js')
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  writeSession({ user: { id: 'u1' }, token: 'jwt' })
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const json = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status })
const urlOf = (call) => new URL(call[0])
const tx = (id) => ({ id, type: 'SAIDA', amount: 10, description: `T${id}`, date: '2026-11-01' })
const totals = { income: 6200, expense: 1281, balance: 4919 }

describe('transactionService com a API', () => {
  it('filtros, busca, ordenação e página viram parâmetros da GET /transactions', async () => {
    fetchMock.mockResolvedValue(
      json(200, { data: [tx('1')], meta: { page: 2, pageSize: 20, total: 21, totals } }),
    )

    const page = await services.transactionService.list({
      q: 'mercado',
      from: '2026-11-01',
      to: undefined,
      categoryIds: ['cat-a', 'cat-b'],
      minAmount: 10,
      sortBy: 'amount',
      order: 'asc',
      page: 2,
      pageSize: 20,
    })

    expect(page).toEqual({ items: [tx('1')], total: 21, page: 2, pageSize: 20, totals })
    const url = urlOf(fetchMock.mock.calls[0])
    expect(url.pathname).toMatch(/\/transactions$/)
    expect(url.searchParams.getAll('categoryIds')).toEqual(['cat-a', 'cat-b'])
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      q: 'mercado',
      from: '2026-11-01',
      minAmount: '10',
      sortBy: 'amount',
      order: 'asc',
      page: '2',
      pageSize: '20',
    })
    expect(url.searchParams.has('to')).toBe(false)
  })

  it('pageSize 0 junta todas as páginas de 100 (estado global)', async () => {
    fetchMock.mockImplementation(async (url) => {
      const page = Number(new URL(url).searchParams.get('page'))
      const size = page < 3 ? 100 : 30
      const data = Array.from({ length: size }, (_, i) => tx(`${page}-${i}`))
      return json(200, { data, meta: { page, pageSize: 100, total: 230, totals } })
    })

    const all = await services.transactionService.list({ pageSize: 0 })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(all.items).toHaveLength(230)
    expect(all.items[100].id).toBe('2-0')
    expect(all).toMatchObject({ total: 230, page: 1, pageSize: 230, totals })
  })

  it('criar, editar e excluir usam POST, PUT e DELETE; erros de validação vão para os campos', async () => {
    const input = {
      type: 'SAIDA',
      amount: 10,
      description: 'X',
      date: '2026-11-01',
      categoryId: 'c',
    }
    fetchMock.mockResolvedValueOnce(json(201, tx('1')))
    await services.transactionService.create(input)
    expect(fetchMock.mock.calls.at(-1)[1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify(input),
    })

    fetchMock.mockResolvedValueOnce(
      json(400, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Verifique os campos destacados.',
          details: [{ field: 'amount', message: 'Informe um valor maior que zero.' }],
        },
      }),
    )
    await expect(services.transactionService.update('1', input)).rejects.toMatchObject({
      status: 400,
      fields: { amount: 'Informe um valor maior que zero.' },
    })
    expect(urlOf(fetchMock.mock.calls.at(-1)).pathname).toMatch(/\/transactions\/1$/)
    expect(fetchMock.mock.calls.at(-1)[1].method).toBe('PUT')

    fetchMock.mockResolvedValueOnce(json(204))
    await expect(services.transactionService.remove('1')).resolves.toBeUndefined()
    expect(fetchMock.mock.calls.at(-1)[1].method).toBe('DELETE')
  })

  it('a requisição cancelada falha com ABORTED', async () => {
    fetchMock.mockImplementation(
      (_url, { signal }) =>
        new Promise((_resolve, reject) =>
          signal.addEventListener('abort', () =>
            reject(new DOMException('The operation was aborted.', 'AbortError')),
          ),
        ),
    )
    const controller = new AbortController()
    const request = services.transactionService.list({ q: 'mer', signal: controller.signal })
    controller.abort()
    await expect(request).rejects.toMatchObject({ code: 'ABORTED' })
  })
})

describe('categoryService com a API', () => {
  it('lista pelo tipo e trata 403 e 409 da API', async () => {
    fetchMock.mockResolvedValueOnce(json(200, [{ id: 'c1', name: 'Lazer' }]))
    await expect(services.categoryService.list({ type: 'SAIDA' })).resolves.toHaveLength(1)
    expect(urlOf(fetchMock.mock.calls[0]).search).toBe('?type=SAIDA')

    fetchMock.mockResolvedValueOnce(
      json(403, {
        error: { code: 'FORBIDDEN', message: 'Categorias padrão não podem ser alteradas.' },
      }),
    )
    await expect(services.categoryService.update('cat-lazer', { name: 'X' })).rejects.toMatchObject(
      {
        status: 403,
      },
    )

    fetchMock.mockResolvedValueOnce(
      json(409, {
        error: { code: 'CATEGORY_IN_USE', message: 'Esta categoria é usada em 2 itens.' },
      }),
    )
    await expect(services.categoryService.remove('c1')).rejects.toMatchObject({
      status: 409,
      code: 'CATEGORY_IN_USE',
      message: 'Esta categoria é usada em 2 itens.',
    })
  })

  it('o que ainda não foi integrado responde NOT_INTEGRATED sem chamar a API', async () => {
    await expect(
      services.authService.requestPasswordReset({ email: 'ana@exemplo.com' }),
    ).rejects.toMatchObject({ code: 'NOT_INTEGRATED' })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
