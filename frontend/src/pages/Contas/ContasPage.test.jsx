import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../../mocks/seed.js'
import { authService, billService, transactionService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'

function renderPage() {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/contas']}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
  return user
}

const card = (name) => screen.getAllByRole('heading', { name })[0].closest('article')
const categoryNames = (dialog) =>
  within(within(dialog).getByLabelText('Categoria'))
    .getAllByRole('option')
    .map((o) => o.textContent)

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('contas a pagar e a receber: cadastro', () => {
  it('lista as contas com tipo, categoria, valor e vencimento; recorrentes têm ícone', async () => {
    renderPage()
    await screen.findByRole('heading', { name: 'Internet' })

    expect(card('Internet')).toHaveTextContent('A pagar · Moradia')
    expect(card('Internet')).toHaveTextContent(/R\$\s99,90/)
    expect(card('Internet')).toHaveTextContent('Vence em')
    expect(
      within(card('Internet')).getByRole('img', { name: 'Repete todo mês' }),
    ).toBeInTheDocument()
    expect(within(card('Conta de luz')).queryByRole('img', { name: 'Repete todo mês' })).toBeNull()
  })

  it('a categoria segue o tipo da conta', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Internet' })
    await user.click(screen.getByRole('button', { name: 'Nova conta' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova conta' })

    expect(within(dialog).getByLabelText('A pagar')).toBeChecked()
    expect(categoryNames(dialog)).toContain('Moradia')
    expect(categoryNames(dialog)).not.toContain('Salário')

    await user.click(within(dialog).getByLabelText('A receber'))
    expect(categoryNames(dialog)).toContain('Salário')
    expect(categoryNames(dialog)).not.toContain('Moradia')
  })

  it('mostra erro nos campos obrigatórios e no valor zero', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Internet' })
    await user.click(screen.getByRole('button', { name: 'Nova conta' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova conta' })
    await user.click(within(dialog).getByRole('button', { name: 'Cadastrar conta' }))

    expect(within(dialog).getByLabelText('Descrição')).toHaveAccessibleDescription(
      'Informe a descrição.',
    )
    expect(within(dialog).getByLabelText('Valor')).toHaveAccessibleDescription(
      'Informe um valor maior que zero.',
    )
    expect(within(dialog).getByLabelText('Vencimento')).toHaveAccessibleDescription(
      'Informe o vencimento.',
    )
    expect(within(dialog).getByLabelText('Categoria')).toHaveAccessibleDescription(
      'Escolha a categoria.',
    )
  })

  it('cadastra uma conta recorrente', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Internet' })
    await user.click(screen.getByRole('button', { name: 'Nova conta' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova conta' })

    await user.type(within(dialog).getByLabelText('Descrição'), 'Academia')
    await user.type(within(dialog).getByLabelText('Valor'), '12000')
    fireEvent.change(within(dialog).getByLabelText('Vencimento'), {
      target: { value: '2026-12-05' },
    })
    await user.selectOptions(within(dialog).getByLabelText('Categoria'), 'Saúde')
    await user.click(within(dialog).getByLabelText(/Repete todo mês/))
    await user.click(within(dialog).getByRole('button', { name: 'Cadastrar conta' }))

    expect(await screen.findByText('Conta cadastrada.')).toBeInTheDocument()
    expect(card('Academia')).toHaveTextContent('A pagar · Saúde')
    const created = (await billService.list()).find((b) => b.description === 'Academia')
    expect(created).toMatchObject({
      type: 'PAGAR',
      amount: 120,
      dueDate: '2026-12-05',
      categoryId: 'cat-saude',
      recurring: true,
    })
  })

  it('edita uma conta com o formulário preenchido', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Internet' })
    await user.click(screen.getByRole('button', { name: 'Editar conta Internet' }))
    const dialog = screen.getByRole('dialog', { name: 'Editar conta' })

    expect(within(dialog).getByLabelText('Descrição')).toHaveValue('Internet')
    expect(within(dialog).getByLabelText(/Repete todo mês/)).toBeChecked()
    await user.clear(within(dialog).getByLabelText('Descrição'))
    await user.type(within(dialog).getByLabelText('Descrição'), 'Internet fibra')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }))

    expect(await screen.findByRole('heading', { name: 'Internet fibra' })).toBeInTheDocument()
  })

  it('excluir uma conta paga avisa e mantém a transação do pagamento', async () => {
    const paid = (await billService.list()).find((b) => b.description === 'Venda de bicicleta')
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Venda de bicicleta' })

    await user.click(screen.getByRole('button', { name: 'Excluir conta Venda de bicicleta' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Excluir conta?' })
    expect(dialog).toHaveTextContent('A transação criada no recebimento continua no seu extrato')
    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    expect(await screen.findByText('Conta excluída.')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Venda de bicicleta' })).not.toBeInTheDocument(),
    )
    await expect(transactionService.get(paid.transactionId)).resolves.toBeTruthy()
  })

  it('excluir uma conta pendente não mostra o aviso de transação', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Conta de luz' })
    await user.click(screen.getByRole('button', { name: 'Excluir conta Conta de luz' }))
    expect(screen.getByRole('alertdialog')).not.toHaveTextContent('continua no seu extrato')
  })

  it('sem contas, convida a cadastrar a primeira', async () => {
    writeSession(
      await authService.register({ name: 'Bruno', email: 'b@x.com', password: '12345678' }),
    )
    renderPage()
    expect(await screen.findByText('Nenhuma conta cadastrada')).toBeInTheDocument()
  })
})
