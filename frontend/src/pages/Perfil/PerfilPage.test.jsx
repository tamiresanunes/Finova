import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { readSession, writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../../mocks/seed.js'
import { authService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'

function renderPage(path = '/perfil') {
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

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('perfil', () => {
  it('mostra os dados da conta, com iniciais e desde quando é membro', async () => {
    renderPage()
    expect(
      await screen.findByRole('heading', { level: 2, name: DEMO_USER.name }),
    ).toBeInTheDocument()
    expect(screen.getByText('AS')).toBeInTheDocument()
    expect(screen.getByText(/^Membro desde \w+ de \d{4}$/)).toBeInTheDocument()
    expect(field('Nome')).toHaveValue(DEMO_USER.name)
    expect(field('E-mail')).toHaveValue(DEMO_USER.email)
  })

  it('salva as alterações e o nome novo aparece no resto do sistema', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { level: 2, name: DEMO_USER.name })

    await user.clear(field('Nome'))
    await user.type(field('Nome'), 'Beatriz Lima')
    await user.type(field('Telefone'), '51988887777')
    expect(field('Telefone')).toHaveValue('(51) 98888-7777')
    await user.type(field('Cidade'), 'Porto Alegre, RS')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    expect(await screen.findByText('Perfil atualizado.')).toBeInTheDocument()
    expect(await authService.me()).toMatchObject({
      name: 'Beatriz Lima',
      phone: '(51) 98888-7777',
      city: 'Porto Alegre, RS',
    })
    expect(readSession().user.name).toBe('Beatriz Lima')

    await user.click(screen.getByRole('link', { name: 'Dashboard' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Olá, Beatriz' }),
    ).toBeInTheDocument()
  })

  it('valida nome, e-mail e telefone', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { level: 2, name: DEMO_USER.name })

    await user.clear(field('Nome'))
    await user.clear(field('E-mail'))
    await user.type(field('E-mail'), 'sem-arroba')
    await user.type(field('Telefone'), '1199')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    expect(field('Nome')).toHaveAccessibleDescription('Informe seu nome.')
    expect(field('E-mail')).toHaveAccessibleDescription('Informe um e-mail válido.')
    expect(field('Telefone')).toHaveAccessibleDescription(
      'Informe o telefone com DDD, como (11) 99999-0000.',
    )
    expect(field('Nome')).toHaveFocus()
  })

  it('não deixa usar o e-mail de outra conta', async () => {
    await authService.register({ name: 'Bruno', email: 'bruno@x.com', password: '12345678' })
    const user = renderPage()
    await screen.findByRole('heading', { level: 2, name: DEMO_USER.name })

    await user.clear(field('E-mail'))
    await user.type(field('E-mail'), 'bruno@x.com')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    expect(await screen.findByText('Este e-mail já está cadastrado.')).toBeInTheDocument()
  })

  it('troca a senha conferindo a atual; a nova vale no login', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { level: 2, name: 'Senha' })
    const submit = () => user.click(screen.getByRole('button', { name: 'Trocar senha' }))

    await submit()
    expect(screen.getByText('Informe sua senha atual.')).toBeInTheDocument()

    await user.type(field('Senha atual'), 'errada123')
    await user.type(field('Nova senha'), 'nova-senha-1')
    await user.type(field('Confirmar nova senha'), 'nova-senha-1')
    await submit()
    expect(await screen.findByText('Senha atual incorreta.')).toBeInTheDocument()

    await user.clear(field('Senha atual'))
    await user.type(field('Senha atual'), DEMO_USER.password)
    await submit()
    expect(await screen.findByText('Senha alterada.')).toBeInTheDocument()
    expect(field('Senha atual')).toHaveValue('')
    await expect(
      authService.login({ email: DEMO_USER.email, password: 'nova-senha-1' }),
    ).resolves.toMatchObject({ user: { id: DEMO_USER.id } })
  })

  it('a confirmação precisa ser igual à nova senha', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { level: 2, name: 'Senha' })
    await user.type(field('Senha atual'), DEMO_USER.password)
    await user.type(field('Nova senha'), 'nova-senha-1')
    await user.type(field('Confirmar nova senha'), 'outra-senha-1')
    await user.click(screen.getByRole('button', { name: 'Trocar senha' }))
    expect(screen.getByText('As senhas não são iguais.')).toBeInTheDocument()
  })
})
