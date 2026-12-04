import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dashboardService, transactionService } from '../../services/index.js'
import { formatMonth } from '../../utils/date.js'
import { calcBalanceEvolution } from '../../utils/finance/index.js'
import IncomeExpenseChart from './IncomeExpenseChart.jsx'
import SummaryCards from './SummaryCards.jsx'

const TODAY = '2026-11-25'
const tx = (date, type, amount, categoryId = 'c') => ({
  id: `${date}-${type}-${amount}`,
  date,
  type,
  amount,
  categoryId,
  description: 'Item',
})

const goal = (name, accumulated, targetAmount) => ({
  id: name,
  name,
  accumulated,
  targetAmount,
  createdAt: '2026-11-01T12:00:00.000Z',
  deadline: '2027-06-01',
  status: 'EM_DIA',
})
const ready = (data) => ({ status: 'ready', data, retry: () => {} })

const totals = (income, expense) => ({ income, expense, balance: income - expense })
function mockSummary({ monthIncome = 0, monthExpense = 0, previous = totals(0, 0) } = {}) {
  vi.spyOn(dashboardService, 'summary').mockResolvedValue({
    month: '2026-11',
    balance: 4500,
    monthIncome,
    monthExpense,
  })
  vi.spyOn(transactionService, 'list').mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    pageSize: 1,
    totals: previous,
  })
}

const card = (name) => screen.getByRole('heading', { name }).closest('article')

afterEach(() => vi.restoreAllMocks())

describe('cards de resumo', () => {
  it('saldo e totais do mês vêm do resumo da API; a variação compara com o mês anterior até o mesmo dia', async () => {
    mockSummary({ monthIncome: 1000, monthExpense: 500, previous: totals(800, 0) })
    render(<SummaryCards month="2026-11" today={TODAY} changes={0} goals={ready([])} />)

    expect(await screen.findByText(/R\$\s4\.500,00/)).toBeInTheDocument()
    expect(card('Receitas')).toHaveTextContent('+25,0% vs mesmo período do mês anterior')
    expect(card('Despesas')).toHaveTextContent('Sem dados no mesmo período do mês anterior')
    expect(dashboardService.summary).toHaveBeenCalledWith({ month: '2026-11' })
    // Mês em andamento: o mês anterior só até o dia 25
    expect(transactionService.list).toHaveBeenCalledWith({
      from: '2026-10-01',
      to: '2026-10-25',
      pageSize: 1,
    })
  })

  it('mês fechado compara com o mês anterior inteiro (até o último dia dele)', async () => {
    mockSummary()
    render(<SummaryCards month="2026-03" today={TODAY} changes={0} goals={ready([])} />)
    await screen.findByText(/R\$\s4\.500,00/)
    expect(transactionService.list).toHaveBeenCalledWith(
      expect.objectContaining({ from: '2026-02-01', to: '2026-02-28' }),
    )
  })

  it('se o resumo falha, mostra o erro com "Tentar novamente"', async () => {
    mockSummary()
    dashboardService.summary.mockRejectedValueOnce(new Error('falhou'))
    const user = userEvent.setup()
    render(<SummaryCards month="2026-11" today={TODAY} changes={0} goals={ready([])} />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível carregar o resumo')
    await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText(/R\$\s4\.500,00/)).toBeInTheDocument()
  })
})

describe('card de metas', () => {
  it('mostra quanto já foi guardado das metas ativas', async () => {
    mockSummary()
    render(
      <SummaryCards
        month="2026-11"
        today={TODAY}
        changes={0}
        goals={ready([goal('A', 300, 1000), goal('B', 200, 1000)])}
      />,
    )
    await screen.findByText(/R\$\s4\.500,00/)
    expect(card('Metas')).toHaveTextContent('25%')
    expect(card('Metas')).toHaveTextContent('guardado de 2 metas ativas')
  })

  it('sem metas ativas mostra um traço', async () => {
    mockSummary()
    render(<SummaryCards month="2026-11" today={TODAY} changes={0} goals={ready([])} />)
    await screen.findByText(/R\$\s4\.500,00/)
    expect(card('Metas')).toHaveTextContent('—')
    expect(card('Metas')).toHaveTextContent('Nenhuma meta ativa')
  })

  it('se as metas falham, só o card de metas avisa: o resto do resumo aparece', async () => {
    mockSummary()
    render(
      <SummaryCards
        month="2026-11"
        today={TODAY}
        changes={0}
        goals={{ status: 'error', data: undefined, retry: () => {} }}
      />,
    )
    await screen.findByText(/R\$\s4\.500,00/)
    expect(card('Metas')).toHaveTextContent('Não foi possível carregar as metas')
  })
})

describe('gráfico de receitas vs despesas', () => {
  const mockEvolution = (transactions) =>
    vi
      .spyOn(dashboardService, 'evolution')
      .mockImplementation(async ({ from, to }) => calcBalanceEvolution(transactions, from, to))

  it('mostra os 6 meses até o mês escolhido', async () => {
    mockEvolution([tx('2026-11-05', 'ENTRADA', 1000), tx('2026-07-05', 'SAIDA', 400)])
    render(<IncomeExpenseChart month="2026-11" changes={0} />)
    expect(await screen.findByRole('figure')).toHaveAccessibleName(
      `Receitas e despesas de ${formatMonth('2026-06')} a ${formatMonth('2026-11')}`,
    )
    expect(dashboardService.evolution).toHaveBeenCalledWith({ from: '2026-06', to: '2026-11' })
  })

  it('sem movimentações mostra mensagem própria', async () => {
    mockEvolution([])
    render(<IncomeExpenseChart month="2026-11" changes={0} />)
    expect(await screen.findByText('Sem movimentações nos últimos meses')).toBeInTheDocument()
  })

  it('busca de novo quando os dados mudam (changes)', async () => {
    mockEvolution([])
    const { rerender } = render(<IncomeExpenseChart month="2026-11" changes={0} />)
    await screen.findByText('Sem movimentações nos últimos meses')
    rerender(<IncomeExpenseChart month="2026-11" changes={1} />)
    await vi.waitFor(() => expect(dashboardService.evolution).toHaveBeenCalledTimes(2))
  })
})
