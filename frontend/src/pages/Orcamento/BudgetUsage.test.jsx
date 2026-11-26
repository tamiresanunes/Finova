import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import BudgetUsage from './BudgetUsage.jsx'

const MONTH = '2026-11'
const categories = [
  { id: 'moradia', name: 'Moradia', type: 'SAIDA', color: '#000', isSystem: false },
  { id: 'lazer', name: 'Lazer', type: 'SAIDA', color: '#000', isSystem: false },
  { id: 'mercado', name: 'Alimentação', type: 'SAIDA', color: '#000', isSystem: false },
  { id: 'saude', name: 'Saúde', type: 'SAIDA', color: '#000', isSystem: false },
  { id: 'metas', name: 'Metas/Reserva', type: null, color: '#000', isSystem: true },
]
const budgets = [
  { id: 'b1', categoryId: 'moradia', limit: 1000, month: MONTH },
  { id: 'b2', categoryId: 'lazer', limit: 100, month: MONTH },
  { id: 'b3', categoryId: 'mercado', limit: 500, month: MONTH },
]
const tx = (categoryId, amount) => ({ categoryId, amount, type: 'SAIDA', date: '2026-11-10' })
const transactions = [
  tx('moradia', 300),
  tx('lazer', 130),
  tx('mercado', 450),
  tx('saude', 80),
  tx('metas', 600),
]

const money = (text) => text.replace(/\s/g, ' ')
const row = (name) =>
  within(screen.getByRole('region', { name: `Gastos de novembro de 2026` }))
    .getByText(name)
    .closest('li')

function renderUsage(list = transactions) {
  return render(
    <BudgetUsage month={MONTH} budgets={budgets} transactions={list} categories={categories} />,
  )
}

describe('acompanhamento do orçamento', () => {
  it('mostra o total do orçamento, o gasto e quanto ainda pode gastar', () => {
    renderUsage()
    const stat = (label) => screen.getByRole('heading', { name: label }).closest('article')
    expect(money(stat('Orçamento do mês').textContent)).toContain('R$ 1.600,00')
    expect(money(stat('Gasto').textContent)).toContain('R$ 880,00')
    expect(stat('Gasto')).toHaveTextContent('55% do orçamento')
    expect(money(stat('Ainda pode gastar').textContent)).toContain('R$ 720,00')
  })

  it('cada categoria tem gasto, limite, % e status, das mais usadas para as menos', () => {
    renderUsage()
    const list = within(screen.getByRole('region', { name: 'Gastos de novembro de 2026' }))
    const names = list
      .getAllByRole('listitem')
      .map((li) => li.querySelector('.budget-usage__name').textContent)
    expect(names).toEqual(['Lazer', 'Alimentação', 'Moradia'])

    expect(row('Lazer')).toHaveTextContent('Estourado')
    expect(money(row('Lazer').textContent)).toContain('R$ 130,00 de R$ 100,00 · R$ 30,00 acima')
    expect(row('Alimentação')).toHaveTextContent('Próximo do limite')
    expect(row('Moradia')).toHaveTextContent('Dentro do limite')
    expect(within(row('Moradia')).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '30')
  })

  it('a barra passa de 100% de forma visível quando o limite estoura', () => {
    renderUsage()
    const bar = within(row('Lazer')).getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '130')
    expect(bar.querySelector('.progress__limit')).toBeInTheDocument()
    expect(
      within(row('Moradia')).getByRole('progressbar').querySelector('.progress__limit'),
    ).toBeNull()
  })

  it('lista à parte as categorias com gasto e sem orçamento, sem Metas/Reserva', () => {
    renderUsage()
    const card = screen.getByRole('region', { name: 'Categorias sem orçamento' })
    expect(within(card).getAllByRole('listitem')).toHaveLength(1)
    expect(money(card.textContent)).toContain('SaúdeR$ 80,00')
  })

  it('os valores mudam quando as transações mudam', () => {
    const { rerender } = renderUsage([tx('lazer', 50)])
    expect(row('Lazer')).toHaveTextContent('Dentro do limite')
    expect(
      screen.queryByRole('region', { name: 'Categorias sem orçamento' }),
    ).not.toBeInTheDocument()

    rerender(
      <BudgetUsage
        month={MONTH}
        budgets={budgets}
        transactions={[tx('lazer', 50), tx('lazer', 60)]}
        categories={categories}
      />,
    )
    expect(row('Lazer')).toHaveTextContent('Estourado')
  })
})
