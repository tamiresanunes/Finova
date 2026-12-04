import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { GOALS_CATEGORY_ID } from '../../mocks/categories.js'
import { DEMO_USER } from '../../mocks/seed.js'
import { ApiError, goalService, transactionService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'
import { calcBalance } from '../../utils/finance/index.js'

function renderPage() {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/metas']}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
  return user
}

const balance = async () => calcBalance((await transactionService.list({ pageSize: 0 })).items)
const goalByName = async (name) => (await goalService.list()).find((g) => g.name === name)

async function openForm(user, action, goalName) {
  await screen.findByRole('heading', { name: goalName })
  await user.click(screen.getByRole('button', { name: `${action} ${goalName}` }))
  return screen.getByRole('dialog')
}

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)
afterEach(() => vi.restoreAllMocks())

describe('aportes e resgates', () => {
  it('aporte "Tirar do saldo" cria a transação e o saldo diminui', async () => {
    const before = await balance()
    const goal = await goalByName('Viagem de férias')
    const user = renderPage()

    const dialog = await openForm(user, 'Adicionar aporte na meta', 'Viagem de férias')
    expect(within(dialog).getByLabelText(/Tirar do saldo/)).toBeChecked()
    await user.type(within(dialog).getByLabelText('Valor'), '30000')
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar aporte' }))

    expect(await screen.findByText('Aporte registrado.')).toBeInTheDocument()
    expect(await balance()).toBeCloseTo(before - 300)
    expect((await goalByName('Viagem de férias')).accumulated).toBe(goal.accumulated + 300)
    const { items } = await transactionService.list({ q: 'Aporte: Viagem de férias' })
    expect(items[0]).toMatchObject({ type: 'SAIDA', amount: 300, categoryId: GOALS_CATEGORY_ID })
  })

  it('aporte do saldo maior que o saldo avisa, mas deixa confirmar', async () => {
    const before = await balance()
    const user = renderPage()

    const dialog = await openForm(user, 'Adicionar aporte na meta', 'Reserva de emergência')
    // Valor em centavos, R$ 100,00 acima do saldo
    await user.type(
      within(dialog).getByLabelText('Valor'),
      String(Math.round((before + 100) * 100)),
    )
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      /Este aporte deixa seu saldo negativo \(−R\$\s100,00\)/,
    )

    await user.click(within(dialog).getByLabelText(/Já guardado/))
    expect(within(dialog).queryByRole('status')).not.toBeInTheDocument()
    await user.click(within(dialog).getByLabelText(/Tirar do saldo/))
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar aporte' }))

    await screen.findByText(/Aporte registrado\.|Parabéns/)
    expect(await balance()).toBeCloseTo(-100)
  })

  it('aporte manual não mexe no saldo', async () => {
    const before = await balance()
    const user = renderPage()

    const dialog = await openForm(user, 'Adicionar aporte na meta', 'Viagem de férias')
    await user.click(within(dialog).getByLabelText(/Já guardado/))
    await user.type(within(dialog).getByLabelText('Valor'), '10000')
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar aporte' }))

    await screen.findByText('Aporte registrado.')
    expect(await balance()).toBeCloseTo(before)
  })

  it('resgate cria uma Entrada e não pode passar do acumulado', async () => {
    const before = await balance()
    const goal = await goalByName('Viagem de férias')
    const user = renderPage()

    const dialog = await openForm(user, 'Resgatar da meta', 'Viagem de férias')
    await user.type(within(dialog).getByLabelText('Valor'), String(goal.accumulated * 100 + 1))
    await user.click(within(dialog).getByRole('button', { name: 'Resgatar' }))
    expect(within(dialog).getByLabelText('Valor')).toHaveAccessibleDescription(
      /O resgate não pode passar do acumulado/,
    )

    await user.clear(within(dialog).getByLabelText('Valor'))
    await user.type(within(dialog).getByLabelText('Valor'), '10000')
    await user.click(within(dialog).getByRole('button', { name: 'Resgatar' }))

    await screen.findByText('Resgate registrado.')
    expect(await balance()).toBeCloseTo(before + 100)
    const { items } = await transactionService.list({ q: 'Resgate: Viagem de férias' })
    expect(items.some((t) => t.type === 'ENTRADA' && t.amount === 100)).toBe(true)
  })

  it('se a API recusa o resgate, a mensagem dela aparece no campo do valor', async () => {
    // Ex.: o acumulado mudou em outro aparelho depois que a tela carregou
    const message = 'O resgate não pode passar do valor acumulado.'
    vi.spyOn(goalService, 'addContribution').mockRejectedValue(
      new ApiError(400, 'Verifique os campos destacados.', { amount: message }),
    )
    const user = renderPage()
    const dialog = await openForm(user, 'Resgatar da meta', 'Viagem de férias')
    await user.type(within(dialog).getByLabelText('Valor'), '100')
    await user.click(within(dialog).getByRole('button', { name: 'Resgatar' }))

    await waitFor(() =>
      expect(within(dialog).getByLabelText('Valor')).toHaveAccessibleDescription(message),
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('chegar ao valor alvo mostra os parabéns e a meta fica concluída', async () => {
    const goal = await goalByName('Reserva de emergência')
    const missing = goal.targetAmount - goal.accumulated
    const user = renderPage()

    const dialog = await openForm(user, 'Adicionar aporte na meta', 'Reserva de emergência')
    await user.click(within(dialog).getByLabelText(/Já guardado/))
    await user.type(within(dialog).getByLabelText('Valor'), String(missing * 100))
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar aporte' }))

    expect(
      await screen.findByText('Parabéns! Você concluiu a meta "Reserva de emergência".'),
    ).toBeInTheDocument()
    // Saiu da aba de ativas
    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'Reserva de emergência' }),
      ).not.toBeInTheDocument(),
    )
  })
})

describe('histórico da meta', () => {
  it('mostra data, valor, tipo e origem, do mais recente para o mais antigo', async () => {
    const user = renderPage()
    const dialog = await openForm(user, 'Histórico da meta', 'Viagem de férias')
    const list = await within(dialog).findByRole('list', {
      name: 'Histórico da meta Viagem de férias',
    })
    const items = within(list).getAllByRole('listitem')

    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Resgate')
    expect(items[0]).toHaveTextContent('Do saldo')
    expect(items[2]).toHaveTextContent('Aporte')
    expect(items[2]).toHaveTextContent('Manual')
  })

  it('excluir um item também exclui a transação ligada', async () => {
    const goal = await goalByName('Viagem de férias')
    const [withdrawal] = (await goalService.listContributions(goal.id)).filter(
      (c) => c.transactionId,
    )
    const user = renderPage()

    const dialog = await openForm(user, 'Histórico da meta', 'Viagem de férias')
    const list = await within(dialog).findByRole('list')
    await user.click(within(list).getAllByRole('button', { name: /^Excluir Resgate/ })[0])
    const confirm = screen.getByRole('alertdialog')
    expect(confirm).toHaveTextContent('também será excluída do extrato')
    await user.click(within(confirm).getByRole('button', { name: 'Excluir' }))

    expect(await screen.findByText('Resgate excluído.')).toBeInTheDocument()
    await expect(transactionService.get(withdrawal.transactionId)).rejects.toMatchObject({
      status: 404,
    })
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(2))
  })
})
