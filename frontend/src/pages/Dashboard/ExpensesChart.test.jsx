import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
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

function renderChart(transactions, props = {}) {
  render(
    <ExpensesChart
      transactions={transactions}
      categories={categories}
      month="2026-11"
      loading={false}
      {...props}
    />,
  )
}

describe('gráfico de gastos por categoria', () => {
  it('mostra só despesas do mês, sem receitas nem Metas/Reserva, da maior para a menor', () => {
    renderChart([
      tx('lazer', 250),
      tx('moradia', 750),
      tx('salario', 5000, 'ENTRADA'),
      tx('metas', 600),
      tx('moradia', 999, 'SAIDA', '2026-10-30'),
    ])

    expect(legendItems()).toEqual([`Moradia${money(750)}75%`, `Lazer${money(250)}25%`])
    expect(screen.getByText('Total').nextSibling).toHaveTextContent(money(1000))
  })

  it('sem despesas no mês mostra mensagem própria', () => {
    renderChart([tx('salario', 5000, 'ENTRADA')])
    expect(screen.getByText('Nenhuma despesa neste mês')).toBeInTheDocument()
  })

  it('mostra skeleton enquanto carrega', () => {
    const { container } = render(
      <ExpensesChart transactions={[]} categories={[]} month="2026-11" loading />,
    )
    expect(container.querySelector('.skeleton')).toBeInTheDocument()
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
