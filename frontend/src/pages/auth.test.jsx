import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../App.jsx'
import AuthProvider from '../auth/AuthProvider.jsx'
import ToastProvider from '../components/Toast/ToastProvider.jsx'
import { readSession } from '../auth/session.js'
import { setMockFailure } from '../mocks/db.js'
import { DEMO_USER } from '../mocks/seed.js'

function renderAt(path) {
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

const field = (label) => screen.getByLabelText(label)
const submit = (name) => screen.getByRole('button', { name })

describe('login', () => {
  it('mostra os erros abaixo dos campos e foca o primeiro', async () => {
    const user = renderAt('/login')
    await user.type(field('E-mail'), 'ana@')
    await user.click(submit('Entrar'))

    expect(field('E-mail')).toHaveAccessibleDescription('Informe um e-mail válido.')
    expect(field('Senha')).toHaveAccessibleDescription('Informe sua senha.')
    expect(field('E-mail')).toHaveFocus()
  })

  it('dados errados mostram mensagem genérica', async () => {
    const user = renderAt('/login')
    await user.type(field('E-mail'), DEMO_USER.email)
    await user.type(field('Senha'), 'senhaerrada')
    await user.click(submit('Entrar'))

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
    expect(readSession()).toBeNull()
  })

  it('com dados certos, salva a sessão e abre o Dashboard', async () => {
    const user = renderAt('/login')
    await user.type(field('E-mail'), DEMO_USER.email)
    await user.type(field('Senha'), DEMO_USER.password)
    await user.click(submit('Entrar'))

    expect(await screen.findByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument()
    expect(readSession().user.email).toBe(DEMO_USER.email)
  })

  it('depois do login, volta para a página que a pessoa tentou abrir', async () => {
    const user = renderAt('/metas')
    await user.type(field('E-mail'), DEMO_USER.email)
    await user.type(field('Senha'), DEMO_USER.password)
    await user.click(submit('Entrar'))

    expect(await screen.findByRole('heading', { name: 'Metas financeiras' })).toBeInTheDocument()
  })

  it('o botão mostra "carregando" durante a requisição', async () => {
    const user = renderAt('/login')
    setMockFailure(true)
    await user.type(field('E-mail'), DEMO_USER.email)
    await user.type(field('Senha'), DEMO_USER.password)
    const click = user.click(submit('Entrar'))

    await screen.findByRole('button', { busy: true })
    await click
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível entrar')
    expect(submit('Entrar')).toBeEnabled()
  })

  it('o botão do olho mostra e esconde a senha', async () => {
    const user = renderAt('/login')
    expect(field('Senha')).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Mostrar senha' }))
    expect(field('Senha')).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Mostrar senha' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})

describe('cadastro', () => {
  const fill = async (user, values) => {
    for (const [label, value] of Object.entries(values)) {
      if (value) await user.type(field(label), value)
    }
  }

  it('valida campos obrigatórios, senha curta e senhas diferentes', async () => {
    const user = renderAt('/cadastro')
    await user.click(submit('Criar conta'))
    expect(field('Nome')).toHaveAccessibleDescription('Informe seu nome.')
    expect(field('E-mail')).toHaveAccessibleDescription('Informe seu e-mail.')
    expect(field('Nome')).toHaveFocus()

    await fill(user, {
      Nome: 'Bruno',
      'E-mail': 'bruno@x.com',
      Senha: '1234567',
      'Confirmar senha': '12345678',
    })
    await user.click(submit('Criar conta'))
    expect(field('Senha')).toHaveAccessibleDescription(
      'A senha precisa ter pelo menos 8 caracteres.',
    )
    expect(field('Confirmar senha')).toHaveAccessibleDescription('As senhas não são iguais.')
  })

  it('e-mail já cadastrado mostra o erro no campo', async () => {
    const user = renderAt('/cadastro')
    await fill(user, {
      Nome: 'Outra Ana',
      'E-mail': DEMO_USER.email,
      Senha: '12345678',
      'Confirmar senha': '12345678',
    })
    await user.click(submit('Criar conta'))

    expect(await screen.findByText('Este e-mail já está cadastrado.')).toBeInTheDocument()
    expect(field('E-mail')).toHaveAttribute('aria-invalid', 'true')
  })

  it('com sucesso, já entra e abre o Dashboard', async () => {
    const user = renderAt('/cadastro')
    await fill(user, {
      Nome: 'Bruno Lima',
      'E-mail': 'bruno@exemplo.com',
      Senha: '12345678',
      'Confirmar senha': '12345678',
    })
    await user.click(submit('Criar conta'))

    expect(await screen.findByRole('heading', { name: 'Olá, Bruno' })).toBeInTheDocument()
    expect(readSession().user.name).toBe('Bruno Lima')
  })
})

describe('troca de usuário no mesmo navegador', () => {
  it('"Sair" apaga a sessão e os dados em memória: o próximo usuário não vê os do anterior', async () => {
    const user = renderAt('/login')
    await user.type(field('E-mail'), DEMO_USER.email)
    await user.type(field('Senha'), DEMO_USER.password)
    await user.click(submit('Entrar'))
    expect(await screen.findByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument()
    await screen.findByRole('heading', { name: 'Últimas transações' }, { timeout: 5000 })
    expect(screen.queryByText('Nenhuma transação ainda')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sair' }))
    expect(readSession()).toBeNull()
    await user.click(screen.getByRole('link', { name: 'Criar conta' }))
    await user.type(field('Nome'), 'Bruno Lima')
    await user.type(field('E-mail'), 'bruno@exemplo.com')
    await user.type(field('Senha'), '12345678')
    await user.type(field('Confirmar senha'), '12345678')
    await user.click(submit('Criar conta'))

    expect(await screen.findByRole('heading', { name: 'Olá, Bruno' })).toBeInTheDocument()
    expect(
      await screen.findByText('Nenhuma transação ainda', {}, { timeout: 5000 }),
    ).toBeInTheDocument()
  })
})

describe('recuperar senha', () => {
  it('o login leva à tela de recuperar senha', async () => {
    const user = renderAt('/login')
    await user.click(screen.getByRole('link', { name: 'Esqueceu a senha?' }))
    expect(screen.getByRole('heading', { name: 'Esqueceu a senha?' })).toBeInTheDocument()
  })

  it('valida o e-mail antes de enviar', async () => {
    const user = renderAt('/recuperar-senha')
    await user.type(field('E-mail'), 'ana@')
    await user.click(submit('Enviar link'))
    expect(field('E-mail')).toHaveAccessibleDescription('Informe um e-mail válido.')
    expect(field('E-mail')).toHaveFocus()
  })

  it('confirma o envio sem revelar se o e-mail tem conta', async () => {
    const user = renderAt('/recuperar-senha')
    await user.type(field('E-mail'), 'ninguem@exemplo.com')
    await user.click(submit('Enviar link'))

    expect(await screen.findByRole('heading', { name: 'Verifique seu e-mail' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Se existir uma conta com ninguem@exemplo.com',
    )
    await user.click(screen.getByRole('link', { name: 'Voltar para o login' }))
    expect(screen.getByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
  })
})
