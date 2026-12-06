import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../../mocks/seed.js'
import { settingsService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'

function renderPage(path = '/configuracoes') {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
  return user
}

const toggle = (name) => screen.getByRole('switch', { name })

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)
afterEach(() => delete document.documentElement.dataset.motion)

describe('configurações', () => {
  it('mostra as preferências em grupos, com os valores padrão', async () => {
    renderPage()
    await screen.findByRole('heading', { name: 'Notificações' })
    for (const group of ['Aparência', 'Privacidade', 'Dados', 'Categorias']) {
      expect(screen.getByRole('heading', { name: group })).toBeInTheDocument()
    }
    expect(toggle('Alertas de gasto alto')).toHaveAttribute('aria-checked', 'true')
    expect(toggle('Animações')).toHaveAttribute('aria-checked', 'true')
    expect(toggle('Ocultar saldos')).toHaveAccessibleDescription(
      'Esconder saldo, receitas e despesas no Dashboard',
    )
  })

  it('cada chave é salva na hora', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Notificações' })

    await user.click(toggle('Alertas de gasto alto'))
    expect(await screen.findByText('Preferência salva.')).toBeInTheDocument()
    expect(toggle('Alertas de gasto alto')).toHaveAttribute('aria-checked', 'false')
    expect((await settingsService.get()).spendingAlerts).toBe(false)
  })

  it('resumo semanal e backup automático aparecem como "em breve", desligados', async () => {
    renderPage()
    await screen.findByRole('heading', { name: 'Notificações' })
    for (const name of ['Resumo semanal', 'Backup automático']) {
      expect(toggle(name)).toBeDisabled()
      expect(toggle(name)).toHaveAttribute('aria-checked', 'false')
      expect(toggle(name)).toHaveAccessibleDescription(/^Em breve/)
    }
  })

  it('desligar lembretes de metas tira o alerta de meta do sino', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Notificações' })
    // O seed tem a meta "Viagem de férias" atrasada, que gera o alerta de meta em risco
    const bell = await screen.findByRole('button', { name: /^Alertas: \d+ ativos$/ })
    const before = Number(bell.getAttribute('aria-label').match(/\d+/)[0])

    await user.click(toggle('Lembretes de metas'))
    await screen.findByText('Preferência salva.')
    expect(bell).toHaveAccessibleName(
      before === 1 ? 'Alertas: nenhum ativo' : `Alertas: ${before - 1} ativos`,
    )
  })

  it('desligar animações marca a página para não animar', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Notificações' })
    await user.click(toggle('Animações'))
    await screen.findByText('Preferência salva.')
    expect(document.documentElement.dataset.motion).toBe('off')
  })

  it('ocultar saldos esconde os valores do Dashboard', async () => {
    await settingsService.update({ hideBalances: true })
    renderPage('/')
    const balance = (await screen.findByRole('heading', { name: 'Saldo atual' })).closest('article')
    expect(within(balance).getByText('Valor oculto')).toBeInTheDocument()
    expect(balance).not.toHaveTextContent(/R\$\s\d/)
  })

  it('leva para o cadastro de categorias', async () => {
    const user = renderPage()
    await user.click(await screen.findByRole('link', { name: 'Gerenciar categorias' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Categorias' })).toBeInTheDocument()
  })
})
