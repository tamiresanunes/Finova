import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dashboardService } from '../../services/index.js'
import { formatMonth } from '../../utils/date.js'
import { calcBalanceEvolution } from '../../utils/finance/index.js'
import { formatCurrency } from '../../utils/format.js'
import BalanceChart from './BalanceChart.jsx'

const tx = (date, type, amount) => ({ date, type, amount, categoryId: 'c' })
const transactions = [
  tx('2026-01-05', 'ENTRADA', 1000),
  tx('2026-06-05', 'ENTRADA', 5000),
  tx('2026-06-10', 'SAIDA', 1500),
  tx('2026-09-05', 'ENTRADA', 5000),
  tx('2026-11-10', 'SAIDA', 2000),
]

const chart = () => screen.getByRole('figure')

// A API (ou o simulado) calcula a evolução; aqui, com as mesmas regras sobre as transações acima
function renderChart(list = transactions) {
  vi.spyOn(dashboardService, 'evolution').mockImplementation(async ({ from, to }) =>
    calcBalanceEvolution(list, from, to),
  )
  const user = userEvent.setup()
  render(<BalanceChart month="2026-11" changes={0} />)
  return user
}

afterEach(() => vi.restoreAllMocks())

describe('gráfico de evolução do saldo', () => {
  it('mostra 6 meses por padrão, terminando no mês escolhido, com o saldo acumulado', async () => {
    renderChart()
    await screen.findByRole('figure')
    expect(dashboardService.evolution).toHaveBeenCalledWith({ from: '2026-06', to: '2026-11' })
    const [first, last] = [
      calcBalanceEvolution(transactions, '2026-06', '2026-11')[0],
      calcBalanceEvolution(transactions, '2026-06', '2026-11')[5],
    ]
    // O saldo de junho já conta a receita de janeiro, que veio antes do período
    expect(first.balance).toBe(4500)
    expect(chart()).toHaveAccessibleName(
      `Saldo foi de ${formatCurrency(first.balance)} em ${formatMonth('2026-06')} para ${formatCurrency(last.balance)} em ${formatMonth('2026-11')}`,
    )
    expect(screen.getByRole('combobox', { name: 'Período do gráfico' })).toHaveValue('6')
  })

  it('troca o período para 3 e 12 meses', async () => {
    const user = renderChart()
    await screen.findByRole('figure')
    const select = screen.getByRole('combobox', { name: 'Período do gráfico' })

    await user.selectOptions(select, '3 meses')
    await waitFor(() =>
      expect(chart()).toHaveAccessibleName(new RegExp(`em ${formatMonth('2026-09')} para`)),
    )

    await user.selectOptions(select, '12 meses')
    await waitFor(() =>
      expect(chart()).toHaveAccessibleName(new RegExp(`em ${formatMonth('2025-12')} para`)),
    )
  })

  it('período personalizado escolhe os meses e avisa se o fim vem antes do início', async () => {
    const user = renderChart()
    await screen.findByRole('figure')
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Período do gráfico' }),
      'Personalizado',
    )

    const from = screen.getByLabelText('De')
    const to = screen.getByLabelText('Até')
    expect(from).toHaveValue('2026-06')
    expect(to).toHaveValue('2026-11')

    fireEvent.change(to, { target: { value: '2026-03' } })
    expect(to).toHaveAccessibleDescription('O mês final precisa ser depois do inicial.')
    await waitFor(() => expect(screen.queryByRole('figure')).not.toBeInTheDocument())

    // A API aceita até 24 meses
    fireEvent.change(to, { target: { value: '2026-11' } })
    fireEvent.change(from, { target: { value: '2024-01' } })
    expect(to).toHaveAccessibleDescription('Escolha um período de até 24 meses.')
  })

  it('sem movimentações no período mostra mensagem própria', async () => {
    renderChart([])
    expect(await screen.findByText('Sem movimentações neste período')).toBeInTheDocument()
  })

  it('mostra skeleton enquanto carrega e erro com "Tentar novamente" se falhar', async () => {
    vi.spyOn(dashboardService, 'evolution').mockRejectedValue(new Error('falhou'))
    const { container } = render(<BalanceChart month="2026-11" changes={0} />)
    expect(within(container).queryByRole('figure')).not.toBeInTheDocument()
    expect(container.querySelector('.skeleton')).toBeInTheDocument()
    expect(await screen.findByText('Não foi possível carregar o gráfico')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument()
  })
})
