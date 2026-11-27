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
import { today } from '../../utils/date.js'
import { formatCurrency } from '../../utils/format.js'

function renderPage(path = '/contas') {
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
    const user = renderPage('/contas?tipo=receber')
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

describe('contas: lista, status e pagamento', () => {
  it('mostra os totais de a pagar pendente, a receber pendente e vencido', async () => {
    const bills = await billService.list()
    // O formatador usa espaço não separável; a tela é comparada com espaço normal
    const sum = (list) =>
      formatCurrency(list.reduce((total, b) => total + b.amount, 0)).replace(/\s/g, ' ')
    const unpaid = (type) => bills.filter((b) => b.type === type && !b.paidAt)
    const overdue = bills.filter((b) => !b.paidAt && b.dueDate < today())
    renderPage()
    await screen.findByRole('heading', { name: 'Internet' })
    const stat = (label) => screen.getByRole('heading', { name: label }).closest('article')

    expect(stat('A pagar pendente')).toHaveTextContent(sum(unpaid('PAGAR')))
    expect(stat('A receber pendente')).toHaveTextContent(sum(unpaid('RECEBER')))
    expect(stat('Total vencido')).toHaveTextContent(sum(overdue))
  })

  it('abas separam a pagar e a receber, e o filtro mostra só um status', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Internet' })
    expect(screen.queryByRole('heading', { name: 'Venda de bicicleta' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Vencidas' }))
    expect(screen.getByRole('heading', { name: 'Conta de luz' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Internet' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'A receber' }))
    expect(screen.getByText('Nenhuma conta a receber em "Vencidas"')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Todas' }))
    expect(screen.getByRole('heading', { name: 'Venda de bicicleta' })).toBeInTheDocument()
  })

  it('vencida fica em destaque e a que vence em até 3 dias avisa quantos faltam', async () => {
    renderPage()
    await screen.findByRole('heading', { name: 'Internet' })

    expect(card('Conta de luz')).toHaveClass('bill-card--overdue')
    expect(card('Conta de luz')).toHaveTextContent('Vencida')
    expect(card('Conta de luz')).toHaveTextContent(/Venceu há \d+ dias/)
    expect(card('Internet')).toHaveTextContent(/Vence em [1-3] dias?|Vence hoje/)
    expect(card('Internet')).toHaveTextContent('Pendente')
  })

  it('marcar como paga cria a Saída, a conta fica paga e a recorrente ganha a do próximo mês', async () => {
    const before = (await transactionService.list({ pageSize: 0 })).total
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Internet' })

    await user.click(screen.getByRole('button', { name: 'Marcar Internet como paga' }))
    const dialog = screen.getByRole('dialog', { name: 'Marcar como paga' })
    expect(within(dialog).getByLabelText('Valor pago').value).toMatch(/99,90/)
    await user.clear(within(dialog).getByLabelText('Valor pago'))
    await user.type(within(dialog).getByLabelText('Valor pago'), '10500')
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }))

    expect(await screen.findByText(/Conta paga\. A do próximo mês vence em/)).toBeInTheDocument()
    const internet = (await billService.list()).filter((b) => b.description === 'Internet')
    expect(internet).toHaveLength(2)
    expect(internet.find((b) => b.paidAt)).toBeTruthy()
    const { items, total } = await transactionService.list({ q: 'Internet', pageSize: 0 })
    expect(total).toBeGreaterThan(0)
    expect(items[0]).toMatchObject({ type: 'SAIDA', amount: 105 })
    expect((await transactionService.list({ pageSize: 0 })).total).toBe(before + 1)
  })

  it('marcar como recebida cria uma Entrada', async () => {
    const user = renderPage('/contas?tipo=receber')
    await screen.findByRole('heading', { name: /cliente Aurora/ })
    await user.click(
      screen.getByRole('button', { name: /^Marcar Projeto freelance .* como recebida$/ }),
    )
    await user.click(
      within(screen.getByRole('dialog', { name: 'Marcar como recebida' })).getByRole('button', {
        name: 'Confirmar',
      }),
    )

    expect(await screen.findByText('Conta recebida.')).toBeInTheDocument()
    const { items } = await transactionService.list({ q: 'cliente Aurora' })
    expect(items[0]).toMatchObject({ type: 'ENTRADA', amount: 1200 })
  })

  it('excluir a transação do pagamento faz a conta voltar para pendente', async () => {
    const sale = (await billService.list()).find((b) => b.description === 'Venda de bicicleta')
    await transactionService.remove(sale.transactionId)
    renderPage('/contas?tipo=receber')

    const saleCard = (await screen.findByRole('heading', { name: 'Venda de bicicleta' })).closest(
      'article',
    )
    expect(saleCard).toHaveTextContent('Vencida')
    expect(
      within(saleCard).getByRole('button', { name: 'Marcar Venda de bicicleta como recebida' }),
    ).toBeInTheDocument()
  })
})
