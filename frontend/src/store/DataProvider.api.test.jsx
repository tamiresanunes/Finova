import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeSession } from '../auth/session.js'

// Transição da M7: com a API ligada, só as configurações ainda não foram integradas e entram com o padrão
let DataProvider
let useData
let fetchMock
beforeEach(async () => {
  vi.stubEnv('VITE_USE_MOCK', 'false')
  vi.resetModules()
  ;({ default: DataProvider } = await import('./DataProvider.jsx'))
  ;({ useData } = await import('./useData.js'))
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  writeSession({ user: { id: 'u1' }, token: 'jwt' })
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const json = (status, body) => new Response(JSON.stringify(body), { status })
const page = (data) => ({
  data,
  meta: {
    page: 1,
    pageSize: 100,
    total: data.length,
    totals: { income: 0, expense: 0, balance: 0 },
  },
})

function Summary() {
  const { status, categories, transactions, goals, bills, alerts, settings } = useData()
  if (status !== 'ready') return <p>{status}</p>
  return (
    <p>
      {`${categories.length} categorias, ${transactions.length} transações, ${goals.length} metas, ` +
        `${bills.length} contas, ${alerts.length} alertas, ${settings ? 'com' : 'sem'} configurações`}
    </p>
  )
}

describe('DataProvider com a API ligada', () => {
  it('carrega da API; as configurações, ainda não integradas, entram com o padrão', async () => {
    fetchMock.mockImplementation(async (url) => {
      const { pathname } = new URL(url)
      if (pathname.endsWith('/categories')) return json(200, [{ id: 'c1' }, { id: 'c2' }])
      if (pathname.endsWith('/alerts')) return json(200, [{ key: 'a' }])
      if (pathname.endsWith('/goals')) return json(200, [{ id: 'g1' }, { id: 'g2' }])
      if (pathname.endsWith('/bills')) return json(200, [{ id: 'b1' }, { id: 'b2' }, { id: 'b3' }])
      return json(200, page([{ id: 't1' }]))
    })
    render(
      <DataProvider>
        <Summary />
      </DataProvider>,
    )
    expect(
      await screen.findByText(
        '2 categorias, 1 transações, 2 metas, 3 contas, 1 alertas, com configurações',
      ),
    ).toBeInTheDocument()
  })

  it('erro de verdade da API continua mostrando o erro', async () => {
    fetchMock.mockImplementation(async () =>
      json(500, { error: { code: 'INTERNAL_ERROR', message: 'Falhou.' } }),
    )
    render(
      <DataProvider>
        <Summary />
      </DataProvider>,
    )
    expect(await screen.findByText('error')).toBeInTheDocument()
  })
})
