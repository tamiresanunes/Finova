import { cleanup, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App.jsx'
import AuthProvider from '../auth/AuthProvider.jsx'
import { writeSession } from '../auth/session.js'
import ToastProvider from '../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../mocks/seed.js'
import { mockToken } from '../services/request.js'

// Verificação automática de acessibilidade (axe, a mesma base do Lighthouse).
// O contraste de cores não é medido aqui: o jsdom não calcula estilos; ele é coberto por tokens.test.js.
async function violations() {
  const result = await axe.run(document.body, {
    resultTypes: ['violations'],
    rules: { 'color-contrast': { enabled: false } },
  })
  return result.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  )
}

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

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('acessibilidade', () => {
  it.each([
    ['/', 'Últimas transações'],
    ['/transacoes', 'Transações'],
    ['/metas', 'Metas financeiras'],
    ['/contas', 'Contas'],
    ['/configuracoes/categorias', 'Categorias'],
  ])('%s não tem violações', async (path, heading) => {
    renderApp(path)
    await screen.findByRole('heading', { name: heading })
    // Espera os dados carregarem (os blocos saem do skeleton)
    await screen.findAllByRole('list')
    expect(await violations()).toEqual([])
  })

  it('configurações e perfil não têm violações', async () => {
    renderApp('/configuracoes')
    await screen.findByRole('switch', { name: 'Ocultar saldos' })
    expect(await violations()).toEqual([])
    cleanup()

    renderApp('/perfil')
    await screen.findByLabelText('Telefone')
    expect(await violations()).toEqual([])
  })

  it('a tela de login não tem violações', async () => {
    writeSession(null)
    renderApp('/login')
    await screen.findByRole('heading', { name: 'Bem-vindo de volta' })
    expect(await violations()).toEqual([])
  })
})
