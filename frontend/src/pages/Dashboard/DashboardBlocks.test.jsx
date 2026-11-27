import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { formatMonth } from '../../utils/date.js'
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

const goal = (name, accumulated, targetAmount, deadline = '2027-06-01') => ({
  id: name,
  name,
  accumulated,
  targetAmount,
  createdAt: '2026-11-01T12:00:00.000Z',
  deadline,
})

describe('card de metas', () => {
  it('mostra quanto já foi guardado das metas ativas, sem contar as concluídas', () => {
    render(
      <SummaryCards
        transactions={[]}
        goals={[goal('A', 300, 1000), goal('B', 200, 1000), goal('Concluída', 500, 500)]}
        month="2026-11"
        today={TODAY}
        loading={false}
      />,
    )
    const card = screen.getByRole('heading', { name: 'Metas' }).closest('article')
    expect(card).toHaveTextContent('25%')
    expect(card).toHaveTextContent('guardado de 2 metas ativas')
  })

  it('sem metas ativas mostra um traço', () => {
    render(
      <SummaryCards transactions={[]} goals={[]} month="2026-11" today={TODAY} loading={false} />,
    )
    const card = screen.getByRole('heading', { name: 'Metas' }).closest('article')
    expect(card).toHaveTextContent('—')
    expect(card).toHaveTextContent('Nenhuma meta ativa')
  })
})

describe('gráfico de receitas vs despesas', () => {
  it('mostra os 6 meses até o mês escolhido', () => {
    render(
      <IncomeExpenseChart
        transactions={[tx('2026-11-05', 'ENTRADA', 1000), tx('2026-07-05', 'SAIDA', 400)]}
        month="2026-11"
        loading={false}
      />,
    )
    expect(screen.getByRole('figure')).toHaveAccessibleName(
      `Receitas e despesas de ${formatMonth('2026-06')} a ${formatMonth('2026-11')}`,
    )
  })

  it('sem movimentações mostra mensagem própria', () => {
    render(<IncomeExpenseChart transactions={[]} month="2026-11" loading={false} />)
    expect(screen.getByText('Sem movimentações nos últimos meses')).toBeInTheDocument()
  })
})
