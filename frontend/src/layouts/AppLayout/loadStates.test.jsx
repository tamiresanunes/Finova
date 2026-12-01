import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { setMockFailure } from '../../mocks/db.js'
import { DEMO_USER } from '../../mocks/seed.js'
import { authService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'

function renderApp(path) {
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

const PAGES = [
  ['/', 'Olá, Ana'],
  ['/transacoes', 'Transações'],
  ['/metas', 'Metas financeiras'],
  ['/orcamento', 'Orçamento mensal'],
  ['/contas', 'Contas'],
  ['/relatorios', 'Relatórios'],
  ['/configuracoes/categorias', 'Categorias'],
]

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('estados de carregamento, vazio e erro (com a simulação de erro ligada)', () => {
  it.each(PAGES)(
    '%s: falha ao carregar mostra o erro e "Tentar novamente"',
    async (path, title) => {
      setMockFailure(true)
      const user = renderApp(path)

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('Não foi possível carregar os dados')

      setMockFailure(false)
      await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    },
  )

  it('uma ação que falha mostra o erro e libera o botão para tentar de novo', async () => {
    const user = renderApp('/transacoes')
    await screen.findByRole('table', { name: 'Transações' })
    await user.click(screen.getByRole('button', { name: 'Nova transação' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova transação' })
    await user.type(within(dialog).getByLabelText('Descrição'), 'Café')
    await user.type(within(dialog).getByLabelText('Valor'), '500')
    await user.selectOptions(within(dialog).getByLabelText('Categoria'), 'Alimentação')

    setMockFailure(true)
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Não foi possível salvar a transação',
    )
    expect(within(dialog).getByRole('button', { name: 'Adicionar' })).toBeEnabled()
  })

  it('listas vazias têm mensagem e um botão de ação', async () => {
    writeSession(
      await authService.register({ name: 'Bruno', email: 'b@x.com', password: '12345678' }),
    )
    const user = renderApp('/')

    const recent = (await screen.findByRole('heading', { name: 'Últimas transações' })).closest(
      'section',
    )
    expect(await within(recent).findByText('Nenhuma transação ainda')).toBeInTheDocument()
    await user.click(within(recent).getByRole('button', { name: 'Nova transação' }))
    expect(screen.getByRole('dialog', { name: 'Nova transação' })).toBeInTheDocument()
  })
})
