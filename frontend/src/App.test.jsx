import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App.jsx'
import AuthProvider from './auth/AuthProvider.jsx'
import ToastProvider from './components/Toast/ToastProvider.jsx'

const SESSION_KEY = 'finova:session'
// Usuário de demonstração do banco simulado, para os dados carregarem de verdade
const session = {
  user: { id: 'user-demo', name: 'Ana Souza', email: 'demo@finova.app' },
  token: 'mock-token-user-demo',
}

function renderApp(path, { loggedIn = false } = {}) {
  if (loggedIn) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  localStorage.clear()
})

describe('rotas protegidas', () => {
  it.each([
    '/',
    '/transacoes',
    '/metas',
    '/orcamento',
    '/contas',
    '/relatorios',
    '/configuracoes/categorias',
  ])('sem login, %s manda para o login', (path) => {
    renderApp(path)
    expect(screen.getByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
  })

  it('com login, abre a página pedida dentro do layout', () => {
    renderApp('/metas', { loggedIn: true })
    expect(screen.getByRole('heading', { level: 1, name: 'Metas financeiras' })).toBeInTheDocument()
    expect(screen.getByRole('navigation')).toBeInTheDocument()
  })

  it('logado, quem abre /login ou /cadastro vai para o Dashboard', () => {
    renderApp('/cadastro', { loggedIn: true })
    expect(screen.getByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeInTheDocument()
  })

  it('ignora sessão salva com formato inválido', () => {
    localStorage.setItem(SESSION_KEY, '{quebrado')
    renderApp('/')
    expect(screen.getByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
  })
})

describe('menu lateral', () => {
  it('mostra todos os itens e destaca a página atual', () => {
    renderApp('/transacoes', { loggedIn: true })
    const menu = screen.getByRole('navigation')
    const labels = within(menu)
      .getAllByRole('link')
      .map((link) => link.textContent)
    expect(labels).toEqual([
      'Dashboard',
      'Transações',
      'Metas',
      'Orçamento',
      'Contas',
      'Relatórios',
      'Configurações',
      'Perfil',
    ])
    expect(within(menu).getByRole('link', { name: 'Transações' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(menu).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('navega ao clicar num item', async () => {
    renderApp('/', { loggedIn: true })
    await userEvent.click(screen.getByRole('link', { name: 'Relatórios' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Relatórios' })).toBeInTheDocument()
  })

  it('recolhe e expande pelo botão da barra superior, lembrando a escolha', async () => {
    const { unmount } = renderApp('/', { loggedIn: true })
    const toggle = screen.getByRole('button', { name: 'Recolher menu' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(toggle)

    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    // Recolhido, os nomes continuam acessíveis
    expect(screen.getByRole('link', { name: 'Metas' })).toBeInTheDocument()

    unmount()
    renderApp('/', { loggedIn: true })
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeInTheDocument()
  })

  it('"Sair" encerra a sessão e volta ao login', async () => {
    renderApp('/metas', { loggedIn: true })
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(screen.getByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
    expect(localStorage.getItem(SESSION_KEY)).toBeNull()
  })
})

describe('sessão', () => {
  it('continua ativa ao recarregar a página', () => {
    const { unmount } = renderApp('/', { loggedIn: true })
    unmount()
    renderApp('/contas')
    expect(screen.getByRole('heading', { level: 1, name: 'Contas' })).toBeInTheDocument()
  })

  it('ao abrir o app, confirma a sessão e atualiza os dados do usuário (GET /auth/me)', async () => {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ ...session, user: { ...session.user, name: 'Nome Antigo' } }),
    )
    renderApp('/')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(SESSION_KEY)).user.name).toBe('Ana Souza')
  })

  it('token recusado (401): sai da conta e o login avisa que a sessão expirou', async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, token: 'token-vencido' }))
    renderApp('/metas')
    expect(
      await screen.findByText(
        'Sua sessão expirou. Entre novamente.',
        { selector: '[role="status"]' },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
    expect(localStorage.getItem(SESSION_KEY)).toBeNull()
  })
})

describe('página 404', () => {
  it('aparece para endereços desconhecidos, com link para o Dashboard', () => {
    renderApp('/nao-existe', { loggedIn: true })
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar para o Dashboard' })).toHaveAttribute(
      'href',
      '/',
    )
  })
})

describe('telas de entrada', () => {
  it('login e cadastro têm links entre si', async () => {
    renderApp('/login')
    await userEvent.click(screen.getByRole('link', { name: 'Criar conta' }))
    expect(screen.getByRole('heading', { name: 'Crie sua conta' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Entrar' }))
    expect(screen.getByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
  })
})
