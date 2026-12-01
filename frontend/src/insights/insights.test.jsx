import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App.jsx'
import AuthProvider from '../auth/AuthProvider.jsx'
import { writeSession } from '../auth/session.js'
import ToastProvider from '../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../mocks/seed.js'
import { authService, insightService } from '../services/index.js'
import { mockToken } from '../services/request.js'

function renderApp(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

const card = async (title) =>
  (await screen.findByRole('heading', { name: title })).closest('section')

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('insights', () => {
  it('o serviço devolve no máximo 5, do maior impacto para o menor', async () => {
    const insights = await insightService.list()
    expect(insights.length).toBeGreaterThan(0)
    expect(insights.length).toBeLessThanOrEqual(5)
    const impacts = insights.map((i) => i.impact)
    expect(impacts).toEqual([...impacts].sort((a, b) => b - a))
    expect(await insightService.list({ limit: 2 })).toHaveLength(2)
  })

  it('a página de relatórios mostra os insights do mês com ícone', async () => {
    const expected = await insightService.list()
    renderApp('/relatorios')

    const block = await card('Insights do mês')
    const items = await within(block).findAllByRole('listitem')
    expect(items).toHaveLength(expected.length)
    expect(items[0]).toHaveTextContent(expected[0].title)
    expect(items[0].querySelector('.insight-item__icon svg')).toBeInTheDocument()
  })

  it('o Dashboard mostra os 2 mais relevantes e leva aos relatórios', async () => {
    const [first, second] = await insightService.list()
    renderApp('/')

    const block = await card('Insights')
    const items = await within(block).findAllByRole('listitem')
    expect(items.map((li) => li.querySelector('strong').textContent)).toEqual([
      first.title,
      second.title,
    ])
    expect(within(block).getByRole('link', { name: 'Ver todos' })).toHaveAttribute(
      'href',
      '/relatorios',
    )
  })

  it('sem dados suficientes, avisa para cadastrar mais transações', async () => {
    writeSession(
      await authService.register({ name: 'Bruno', email: 'b@x.com', password: '12345678' }),
    )
    renderApp('/relatorios')
    const block = await card('Insights do mês')
    expect(
      await within(block).findByText('Cadastre mais transações para receber insights.'),
    ).toBeInTheDocument()
  })
})
