import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../../mocks/seed.js'
import { reportService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'
import { addMonths, formatMonth, monthOf, today } from '../../utils/date.js'

function LocationProbe() {
  return <output data-testid="url">{useLocation().search}</output>
}

function renderPage(path) {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ToastProvider>
          <App />
          <LocationProbe />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
  return user
}

const thisMonth = monthOf(today())
const monthsAgo = (n) => monthOf(addMonths(`${thisMonth}-01`, -n))
const chips = () =>
  within(screen.getByRole('list', { name: 'Meses comparados' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent)
const url = () => new URLSearchParams(screen.getByTestId('url').textContent)
const money = (text) => text.replace(/\s/g, ' ')

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('comparação entre meses', () => {
  it('a aba "Comparar meses" começa com o mês atual e o anterior', async () => {
    const user = renderPage('/relatorios')
    await user.click(await screen.findByRole('button', { name: 'Comparar meses' }))

    expect(await screen.findByRole('heading', { name: 'Comparativo' })).toBeInTheDocument()
    expect(chips()).toEqual([formatMonth(monthsAgo(1)), formatMonth(thisMonth)])
    expect(url().get('aba')).toBe('comparar')
  })

  it('a tabela mostra os indicadores de cada mês e a variação com seta e cor', async () => {
    const [previous, current] = await reportService.compare([monthsAgo(1), thisMonth])
    renderPage('/relatorios?aba=comparar')

    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row')
    const labels = rows.slice(1).map((row) => within(row).getByRole('rowheader').textContent)
    expect(labels).toEqual(['Receitas', 'Despesas', 'Resultado', 'Taxa de poupança'])

    const incomeCells = within(rows[1]).getAllByRole('cell')
    expect(money(incomeCells[0].textContent)).toContain(
      money(`R$ ${previous.income.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`),
    )
    const incomeVariation = incomeCells[1].querySelector('.variation')
    const incomeChange = current.variation.income.absolute
    // Os dados de exemplo dependem do dia: as receitas dos dois meses podem empatar
    if (incomeChange === 0) expect(incomeVariation).toHaveTextContent('sem variação')
    else {
      expect(incomeVariation).toHaveTextContent(incomeChange > 0 ? 'Subiu' : 'Caiu')
      expect(incomeVariation).toHaveClass(incomeChange > 0 ? 'text-income' : 'text-expense')
    }

    const expenseVariation = within(rows[2]).getAllByRole('cell')[1].querySelector('.variation')
    const expenseUp = current.variation.expense.absolute > 0
    // Despesa que sobe é ruim
    expect(expenseVariation).toHaveClass(expenseUp ? 'text-expense' : 'text-income')
  })

  it('adiciona e tira meses, entre 2 e 6, e guarda a seleção na URL', async () => {
    const user = renderPage('/relatorios?aba=comparar')
    await screen.findByRole('heading', { name: 'Comparativo' })

    expect(
      screen.getByRole('button', { name: `Tirar ${formatMonth(thisMonth)} da comparação` }),
    ).toBeDisabled()

    fireEvent.change(screen.getByLabelText('Adicionar mês'), { target: { value: monthsAgo(3) } })
    await user.click(screen.getByRole('button', { name: 'Adicionar' }))
    expect(chips()).toEqual([
      formatMonth(monthsAgo(3)),
      formatMonth(monthsAgo(1)),
      formatMonth(thisMonth),
    ])
    expect(url().get('meses')).toBe([monthsAgo(3), monthsAgo(1), thisMonth].join(','))

    await user.click(
      screen.getByRole('button', { name: `Tirar ${formatMonth(monthsAgo(1))} da comparação` }),
    )
    expect(chips()).toEqual([formatMonth(monthsAgo(3)), formatMonth(thisMonth)])
  })

  it('não deixa repetir um mês e para em 6', async () => {
    const six = [0, 1, 2, 3, 4, 5].map(monthsAgo).join(',')
    renderPage(`/relatorios?aba=comparar&meses=${six}`)
    await screen.findByRole('heading', { name: 'Comparativo' })
    expect(chips()).toHaveLength(6)
    expect(screen.queryByLabelText('Adicionar mês')).not.toBeInTheDocument()
  })

  it('mês repetido mostra erro', async () => {
    const user = renderPage('/relatorios?aba=comparar')
    await screen.findByRole('heading', { name: 'Comparativo' })
    fireEvent.change(screen.getByLabelText('Adicionar mês'), { target: { value: thisMonth } })
    await user.click(screen.getByRole('button', { name: 'Adicionar' }))
    expect(screen.getByLabelText('Adicionar mês')).toHaveAccessibleDescription(
      'Este mês já está na comparação.',
    )
  })

  it('mês sem dados aparece com zeros, sem quebrar a tela', async () => {
    renderPage('/relatorios?aba=comparar&meses=2020-01,2020-02')
    const table = await screen.findByRole('table')
    expect(money(table.textContent)).toContain('R$ 0,00')
    expect(screen.getAllByText('Sem despesas neste mês.')).toHaveLength(2)
  })
})
