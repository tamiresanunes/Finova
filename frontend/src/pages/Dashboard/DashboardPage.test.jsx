import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../../mocks/seed.js'
import { authService, transactionService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'
import { addMonths, formatMonth, monthOf, today } from '../../utils/date.js'
import { calcBalance, calcMonthTotals } from '../../utils/finance/index.js'
import { formatCurrency, formatPercent } from '../../utils/format.js'

function renderDashboard(path = '/') {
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

// O formatador usa espaço não separável; o texto da tela é comparado com espaço normal
const money = (value) => formatCurrency(value).replace(/\s/g, ' ')

const card = (label) => screen.getByRole('heading', { name: label }).closest('article')
const allTransactions = async () => (await transactionService.list({ pageSize: 0 })).items
const thisMonth = monthOf(today())
const lastMonth = monthOf(addMonths(`${thisMonth}-01`, -1))

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('Dashboard: cards de resumo', () => {
  it('mostra skeleton enquanto carrega', async () => {
    renderDashboard()
    expect(screen.getByLabelText('Carregando resumo')).toBeInTheDocument()
    await screen.findByRole('heading', { name: 'Saldo atual' })
  })

  it('mostra o saldo de todas as transações e as receitas e despesas do mês atual', async () => {
    const transactions = await allTransactions()
    const totals = calcMonthTotals(transactions, thisMonth)
    renderDashboard()

    await screen.findByRole('heading', { name: 'Saldo atual' })
    expect(card('Saldo atual')).toHaveTextContent(money(calcBalance(transactions)))
    expect(card('Receitas')).toHaveTextContent(money(totals.income))
    expect(card('Despesas')).toHaveTextContent(money(totals.expense))
    expect(screen.getByRole('group', { name: 'Mês' })).toHaveTextContent(formatMonth(thisMonth))
  })

  it('trocar o mês muda receitas e despesas, mas não o saldo atual', async () => {
    const transactions = await allTransactions()
    const previous = calcMonthTotals(transactions, lastMonth)
    const user = renderDashboard()
    await screen.findByRole('heading', { name: 'Saldo atual' })
    const balanceText = card('Saldo atual').textContent

    await user.click(screen.getByRole('button', { name: 'Mês anterior' }))

    expect(screen.getByRole('group', { name: 'Mês' })).toHaveTextContent(formatMonth(lastMonth))
    expect(card('Receitas')).toHaveTextContent(money(previous.income))
    expect(card('Despesas')).toHaveTextContent(money(previous.expense))
    expect(card('Saldo atual').textContent).toBe(balanceText)
  })

  it('abre no mês da URL', async () => {
    renderDashboard(`/?mes=${lastMonth}`)
    await screen.findByRole('heading', { name: 'Saldo atual' })
    expect(screen.getByRole('group', { name: 'Mês' })).toHaveTextContent(formatMonth(lastMonth))
  })

  it('criar uma transação atualiza os cards sem recarregar a página', async () => {
    const user = renderDashboard()
    await screen.findByRole('heading', { name: 'Saldo atual' })
    const before = calcMonthTotals(await allTransactions(), thisMonth)

    await user.click(screen.getByRole('button', { name: 'Nova transação' }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByLabelText('Descrição'), 'Mercado')
    await user.type(within(dialog).getByLabelText('Valor'), '10000')
    await user.selectOptions(within(dialog).getByLabelText('Categoria'), 'Alimentação')
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar' }))

    await waitFor(() => expect(card('Despesas')).toHaveTextContent(money(before.expense + 100)))
  })

  it('saldo negativo aparece na cor de alerta', async () => {
    writeSession(
      await authService.register({ name: 'Bruno', email: 'b@x.com', password: '12345678' }),
    )
    await transactionService.create({
      type: 'SAIDA',
      amount: 80,
      description: 'Conta',
      date: today(),
      categoryId: 'cat-moradia',
    })
    renderDashboard()

    await screen.findByRole('heading', { name: 'Saldo atual' })
    const value = await within(card('Saldo atual')).findByText(money(-80))
    expect(value).toHaveClass('text-expense')
    expect(card('Receitas')).toHaveTextContent('Sem dados no mesmo período do mês anterior')
  })

  it('no mês atual compara com o mês anterior só até o mesmo dia', async () => {
    const transactions = await allTransactions()
    const day = Number(today().slice(8, 10))
    const current = calcMonthTotals(transactions, thisMonth)
    const previous = calcMonthTotals(transactions, lastMonth, { untilDay: day })
    renderDashboard()
    await screen.findByRole('heading', { name: 'Saldo atual' })

    const note = card('Despesas').querySelector('.stat-card__note').textContent
    if (previous.expense === 0) {
      expect(note).toBe('Sem dados no mesmo período do mês anterior')
    } else {
      const percent = ((current.expense - previous.expense) / previous.expense) * 100
      expect(note.replace(/\s/g, ' ')).toBe(
        `${percent > 0 ? '+' : ''}${formatPercent(percent, 1)} vs mesmo período do mês anterior`.replace(
          /\s/g,
          ' ',
        ),
      )
    }
  })

  it('num mês fechado compara com o mês anterior inteiro', async () => {
    renderDashboard(`/?mes=${lastMonth}`)
    await screen.findByRole('heading', { name: 'Saldo atual' })
    expect(card('Despesas')).toHaveTextContent(/vs mês anterior|Sem dados no mês anterior/)
  })
})
