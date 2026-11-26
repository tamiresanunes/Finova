import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { writeSession } from '../auth/session.js'
import ToastProvider from '../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../mocks/seed.js'
import { billService, goalService, transactionService } from '../services/index.js'
import { mockToken } from '../services/request.js'
import DataProvider from '../store/DataProvider.jsx'
import { useData } from '../store/useData.js'
import { today } from '../utils/date.js'
import TransactionFormProvider from './TransactionFormProvider.jsx'
import { useTransactionForm } from './useTransactionForm.js'

// Tela de teste: botões que abrem o formulário e o total de transações do estado global
function Screen({ editId }) {
  const { openTransactionForm, confirmDeleteTransaction } = useTransactionForm()
  const { status, transactions } = useData()
  const editing = transactions.find((t) => t.id === editId)
  return (
    <>
      <p>{status === 'ready' ? `${transactions.length} transações` : 'carregando'}</p>
      <button onClick={() => openTransactionForm()}>Abrir nova</button>
      {editing && <button onClick={() => openTransactionForm(editing)}>Abrir edição</button>}
      {editing && <button onClick={() => confirmDeleteTransaction(editing)}>Excluir direto</button>}
    </>
  )
}

async function renderForm({ editId } = {}) {
  const user = userEvent.setup()
  render(
    <ToastProvider>
      <DataProvider>
        <TransactionFormProvider>
          <Screen editId={editId} />
        </TransactionFormProvider>
      </DataProvider>
    </ToastProvider>,
  )
  await screen.findByText(/\d+ transações/)
  return user
}

const dialog = () => screen.getByRole('dialog')
const field = (label) => within(dialog()).getByLabelText(label)
const countText = () => Number(screen.getByText(/\d+ transações/).textContent.split(' ')[0])

beforeEach(() => writeSession({ user: { id: DEMO_USER.id }, token: mockToken(DEMO_USER.id) }))

describe('formulário de transação', () => {
  it('abre com Despesa marcada, data de hoje e foco na descrição', async () => {
    const user = await renderForm()
    await user.click(screen.getByRole('button', { name: 'Abrir nova' }))

    expect(within(dialog()).getByRole('heading', { name: 'Nova transação' })).toBeInTheDocument()
    expect(field('Despesa')).toBeChecked()
    expect(field('Data')).toHaveValue(today())
    expect(field('Descrição')).toHaveFocus()
  })

  it('a categoria mostra só as do tipo escolhido, sem Metas/Reserva', async () => {
    const user = await renderForm()
    await user.click(screen.getByRole('button', { name: 'Abrir nova' }))
    const names = () =>
      within(field('Categoria'))
        .getAllByRole('option')
        .map((option) => option.textContent)

    expect(names()).toContain('Alimentação')
    expect(names()).not.toContain('Salário')
    expect(names()).not.toContain('Metas/Reserva')

    await user.click(field('Receita'))
    expect(names()).toContain('Salário')
    expect(names()).not.toContain('Alimentação')
  })

  it('não salva com campos vazios nem valor zero, e mostra o erro abaixo do campo', async () => {
    const user = await renderForm()
    await user.click(screen.getByRole('button', { name: 'Abrir nova' }))
    await user.clear(field('Data'))
    await user.click(within(dialog()).getByRole('button', { name: 'Adicionar' }))

    expect(field('Descrição')).toHaveAccessibleDescription('Informe a descrição.')
    expect(field('Valor')).toHaveAccessibleDescription('Informe um valor maior que zero.')
    expect(field('Data')).toHaveAccessibleDescription('Informe a data.')
    expect(field('Categoria')).toHaveAccessibleDescription('Escolha a categoria.')
    expect(field('Descrição')).toHaveFocus()
    expect(dialog()).toBeInTheDocument()
  })

  it('só com teclado: preenche, salva com Enter, fecha e atualiza o estado global', async () => {
    const user = await renderForm()
    const before = countText()
    await user.click(screen.getByRole('button', { name: 'Abrir nova' }))

    await user.keyboard('Pão de queijo')
    await user.tab()
    await user.keyboard('1250') // R$ 12,50
    await user.selectOptions(field('Categoria'), 'Alimentação')
    await user.click(field('Descrição'))
    await user.keyboard('{Enter}')

    expect(await screen.findByText('Transação adicionada.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(countText()).toBe(before + 1))

    const { items } = await transactionService.list({ q: 'Pão de queijo' })
    expect(items[0]).toMatchObject({
      type: 'SAIDA',
      amount: 12.5,
      date: today(),
      categoryId: 'cat-alimentacao',
    })
  })

  it('Esc fecha sem salvar', async () => {
    const user = await renderForm()
    const before = countText()
    await user.click(screen.getByRole('button', { name: 'Abrir nova' }))
    await user.keyboard('Rascunho{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(countText()).toBe(before)
  })

  it('na edição, vem preenchido e salva as alterações', async () => {
    const [salary] = (await transactionService.list({ q: 'Salário' })).items
    const user = await renderForm({ editId: salary.id })
    await user.click(screen.getByRole('button', { name: 'Abrir edição' }))

    expect(within(dialog()).getByRole('heading', { name: 'Editar transação' })).toBeInTheDocument()
    expect(field('Receita')).toBeChecked()
    expect(field('Descrição')).toHaveValue('Salário')
    expect(field('Valor').value).toMatch(/^R\$\s6\.200,00$/)
    expect(field('Data')).toHaveValue(salary.date)
    expect(field('Categoria')).toHaveValue('cat-salario')

    await user.clear(field('Descrição'))
    await user.type(field('Descrição'), 'Salário de novembro')
    await user.click(within(dialog()).getByRole('button', { name: 'Salvar alterações' }))

    expect(await screen.findByText('Transação atualizada.')).toBeInTheDocument()
    expect((await transactionService.get(salary.id)).description).toBe('Salário de novembro')
  })

  it('editar a transação de um aporte atualiza o acumulado da meta', async () => {
    const goal = (await goalService.list()).find((g) => g.name === 'Reserva de emergência')
    const [contribution] = (await goalService.listContributions(goal.id)).filter(
      (c) => c.transactionId,
    )
    const user = await renderForm({ editId: contribution.transactionId })
    await user.click(screen.getByRole('button', { name: 'Abrir edição' }))

    expect(field('Categoria')).toBeDisabled()
    expect(field('Despesa')).toBeDisabled()

    await user.clear(field('Valor'))
    await user.type(field('Valor'), '70000') // R$ 700,00 no lugar de R$ 600,00
    await user.click(within(dialog()).getByRole('button', { name: 'Salvar alterações' }))

    await screen.findByText('Transação atualizada.')
    expect((await goalService.get(goal.id)).accumulated).toBe(goal.accumulated + 100)
  })
})

describe('excluir transação', () => {
  const alert = () => screen.getByRole('alertdialog')

  it('pelo modal de edição: confirma mostrando descrição, data e valor, e fecha tudo', async () => {
    const [salary] = (await transactionService.list({ q: 'Salário' })).items
    const user = await renderForm({ editId: salary.id })
    const before = countText()
    await user.click(screen.getByRole('button', { name: 'Abrir edição' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Excluir transação' }))

    expect(within(alert()).getByRole('heading', { name: 'Excluir transação?' })).toBeInTheDocument()
    expect(alert()).toHaveTextContent('Salário')
    expect(alert()).toHaveTextContent(salary.date.split('-').reverse().join('/'))
    expect(alert()).toHaveTextContent(/\+R\$\s6\.200,00/)
    expect(within(alert()).getByRole('button', { name: 'Cancelar' })).toHaveFocus()

    await user.click(within(alert()).getByRole('button', { name: 'Excluir' }))

    expect(await screen.findByText('Transação excluída.')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(countText()).toBe(before - 1))
    await expect(transactionService.get(salary.id)).rejects.toMatchObject({ status: 404 })
  })

  it('cancelar não altera nada e volta para a edição', async () => {
    const [salary] = (await transactionService.list({ q: 'Salário' })).items
    const user = await renderForm({ editId: salary.id })
    const before = countText()
    await user.click(screen.getByRole('button', { name: 'Abrir edição' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Excluir transação' }))
    await user.click(within(alert()).getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(dialog()).toBeInTheDocument()
    expect(countText()).toBe(before)
    await expect(transactionService.get(salary.id)).resolves.toBeTruthy()
  })

  it('avisa e remove o aporte quando a transação é de uma meta', async () => {
    const goal = (await goalService.list()).find((g) => g.name === 'Reserva de emergência')
    const contribution = (await goalService.listContributions(goal.id)).find((c) => c.transactionId)
    const user = await renderForm({ editId: contribution.transactionId })
    await user.click(screen.getByRole('button', { name: 'Excluir direto' }))

    expect(alert()).toHaveTextContent('aporte também será removido')
    await user.click(within(alert()).getByRole('button', { name: 'Excluir' }))
    await screen.findByText('Transação excluída.')
    expect((await goalService.get(goal.id)).accumulated).toBe(
      goal.accumulated - contribution.amount,
    )
  })

  it('avisa e devolve a conta para Pendente quando a transação é um pagamento', async () => {
    const paid = (await billService.list()).find((b) => b.paidAt)
    const user = await renderForm({ editId: paid.transactionId })
    await user.click(screen.getByRole('button', { name: 'Excluir direto' }))

    expect(alert()).toHaveTextContent(`"${paid.description}", que voltará para Pendente`)
    await user.click(within(alert()).getByRole('button', { name: 'Excluir' }))
    await screen.findByText('Transação excluída.')
    expect((await billService.list()).find((b) => b.id === paid.id).paidAt).toBeNull()
  })
})
