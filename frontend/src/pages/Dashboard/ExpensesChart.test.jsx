import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dashboardService } from '../../services/index.js'
import { calcExpensesByCategory } from '../../utils/finance/index.js'
import { formatCurrency } from '../../utils/format.js'
import ExpensesChart from './ExpensesChart.jsx'
import { groupSmallCategories } from './groupCategories.js'

const category = (id, name, type = 'SAIDA', isSystem = false) => ({
  id,
  name,
  type,
  isSystem,
  color: '#000000',
})
const categories = [
  category('moradia', 'Moradia'),
  category('lazer', 'Lazer'),
  category('salario', 'Salário', 'ENTRADA'),
  category('metas', 'Metas/Reserva', null, true),
]
const tx = (categoryId, amount, type = 'SAIDA', date = '2026-11-10') => ({
  categoryId,
  amount,
  type,
  date,
})

const legendItems = () =>
  within(screen.getByRole('list', { name: 'Despesas por categoria' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent.replace(/\s/g, ' '))

const money = (value) => formatCurrency(value).replace(/\s/g, ' ')

// A API (ou o simulado) soma as despesas; aqui, com as mesmas regras sobre as transações do teste
function renderChart(transactions) {
  vi.spyOn(dashboardService, 'expensesByCategory').mockImplementation(async ({ month }) =>
    calcExpensesByCategory(transactions, categories, month),
  )
  render(<ExpensesChart month="2026-11" changes={0} />)
}

afterEach(() => vi.restoreAllMocks())

describe('gráfico de gastos por categoria', () => {
  it('mostra só despesas do mês, sem receitas nem Metas/Reserva, da maior para a menor', async () => {
    renderChart([
      tx('lazer', 250),
      tx('moradia', 750),
      tx('salario', 5000, 'ENTRADA'),
      tx('metas', 600),
      tx('moradia', 999, 'SAIDA', '2026-10-30'),
    ])

    await screen.findByRole('list', { name: 'Despesas por categoria' })
    expect(dashboardService.expensesByCategory).toHaveBeenCalledWith({ month: '2026-11' })
    expect(legendItems()).toEqual([`Moradia${money(750)}75%`, `Lazer${money(250)}25%`])
    expect(screen.getByText('Total').nextSibling).toHaveTextContent(money(1000))
  })

  it('sem despesas no mês mostra mensagem própria', async () => {
    renderChart([tx('salario', 5000, 'ENTRADA')])
    expect(await screen.findByText('Nenhuma despesa neste mês')).toBeInTheDocument()
  })

  it('mostra skeleton enquanto carrega e erro se falhar', async () => {
    vi.spyOn(dashboardService, 'expensesByCategory').mockRejectedValue(new Error('falhou'))
    const { container } = render(<ExpensesChart month="2026-11" changes={0} />)
    expect(container.querySelector('.skeleton')).toBeInTheDocument()
    expect(await screen.findByText('Não foi possível carregar os gastos')).toBeInTheDocument()
  })
})

describe('groupSmallCategories', () => {
  const item = (name, total, percent) => ({ categoryId: name, name, color: '#000', total, percent })

  it('até 6 categorias, não muda nada', () => {
    const items = [1, 2, 3, 4, 5, 6].map((n) => item(`c${n}`, 100 - n, 10))
    expect(groupSmallCategories(items)).toBe(items)
  })

  it('com mais de 6, mantém as 5 maiores e junta o resto em "Outras"', () => {
    const items = [
      item('a', 500, 50),
      item('b', 200, 20),
      item('c', 100, 10),
      item('d', 80, 8),
      item('e', 60, 6),
      item('f', 40.1, 4),
      item('g', 19.9, 2),
    ]
    const grouped = groupSmallCategories(items)
    expect(grouped).toHaveLength(6)
    expect(grouped.slice(0, 5).map((i) => i.name)).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(grouped[5]).toMatchObject({ name: 'Outras', total: 60, percent: 6 })
  })
})
