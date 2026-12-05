import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import BudgetUsage from './BudgetUsage.jsx'

const category = (id, name) => ({ id, name, color: '#000' })
const item = (cat, limit, spent, status) => ({
  category: cat,
  limit,
  spent,
  percent: (spent / limit) * 100,
  status,
})

// Como a API devolve (GET /budgets?month=2026-11): Metas/Reserva já fica de fora
const usage = {
  month: '2026-11',
  items: [
    item(category('mercado', 'Alimentação'), 500, 450, 'PROXIMO'),
    item(category('lazer', 'Lazer'), 100, 130, 'ESTOURADO'),
    item(category('moradia', 'Moradia'), 1000, 300, 'DENTRO'),
  ],
  totals: { limit: 1600, spent: 880, remaining: 720, percent: 55 },
  unbudgeted: [{ category: category('saude', 'Saúde'), spent: 80 }],
}

const money = (text) => text.replace(/\s/g, ' ')
const row = (name) =>
  within(screen.getByRole('region', { name: `Gastos de novembro de 2026` }))
    .getByText(name)
    .closest('li')

const renderUsage = (value = usage) => render(<BudgetUsage usage={value} />)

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

  it('lista à parte as categorias com gasto e sem orçamento', () => {
    renderUsage()
    const card = screen.getByRole('region', { name: 'Categorias sem orçamento' })
    expect(within(card).getAllByRole('listitem')).toHaveLength(1)
    expect(money(card.textContent)).toContain('SaúdeR$ 80,00')
  })

  it('acima do orçamento no total, o card mostra quanto passou', () => {
    renderUsage({
      ...usage,
      totals: { limit: 1600, spent: 1700, remaining: -100, percent: 106.25 },
    })
    const stat = screen.getByRole('heading', { name: 'Acima do orçamento' }).closest('article')
    expect(money(stat.textContent)).toContain('R$ 100,00')
  })
})
