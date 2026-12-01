import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import TransactionFormProvider from '../../transactions/TransactionFormProvider.jsx'
import GoalsSummary from './GoalsSummary.jsx'
import RecentTransactions from './RecentTransactions.jsx'

const TODAY = '2026-11-25'

const categories = [
  { id: 'a', name: 'Alimentação', color: '#000' },
  { id: 's', name: 'Salário', color: '#000' },
]

let seq = 0
const tx = (date, description, type = 'SAIDA', amount = 10) => ({
  id: `t${++seq}`,
  date,
  description,
  type,
  amount,
  categoryId: type === 'ENTRADA' ? 's' : 'a',
  createdAt: `${date}T12:00:0${seq % 10}.000Z`,
})

const goal = (name, accumulated, overrides = {}) => ({
  id: name,
  name,
  accumulated,
  targetAmount: 1000,
  createdAt: '2026-01-01T12:00:00.000Z',
  deadline: '2027-01-01',
  ...overrides,
})

const withRouter = (ui) =>
  render(
    <MemoryRouter>
      <TransactionFormProvider>{ui}</TransactionFormProvider>
    </MemoryRouter>,
  )
const items = (name) => within(screen.getByRole('region', { name })).queryAllByRole('listitem')

describe('últimas transações', () => {
  it('mostra as 5 mais recentes, da mais nova para a mais antiga', () => {
    const transactions = [
      tx('2026-11-01', 'Primeira'),
      tx('2026-11-20', 'Mais nova', 'ENTRADA', 500),
      tx('2026-11-05', 'C'),
      tx('2026-10-31', 'Antiga'),
      tx('2026-11-10', 'B'),
      tx('2026-11-15', 'A'),
    ]
    withRouter(
      <RecentTransactions transactions={transactions} categories={categories} loading={false} />,
    )

    const descriptions = items('Últimas transações').map(
      (li) => li.querySelector('.recent-list__description').textContent,
    )
    expect(descriptions).toEqual(['Mais nova', 'A', 'B', 'C', 'Primeira'])
    expect(items('Últimas transações')[0]).toHaveTextContent('Salário · 20/11/2026')
    expect(items('Últimas transações')[0]).toHaveTextContent(/\+R\$\s500,00/)
  })

  it('tem link "Ver todas" para a tela de transações', () => {
    withRouter(<RecentTransactions transactions={[]} categories={categories} loading={false} />)
    expect(screen.getByRole('link', { name: 'Ver todas' })).toHaveAttribute('href', '/transacoes')
    expect(screen.getByText('Nenhuma transação ainda')).toBeInTheDocument()
  })
})

describe('metas no dashboard', () => {
  it('mostra até 3 metas ativas, sem as concluídas, com progresso e status', () => {
    const goals = [
      goal('Concluída', 1000),
      goal('Em dia', 100),
      goal('Atrasada', 0, { deadline: '2026-11-01' }),
      goal('Terceira', 50),
      goal('Quarta', 20),
    ]
    withRouter(<GoalsSummary goals={goals} today={TODAY} loading={false} />)

    const list = items('Metas')
    expect(list).toHaveLength(3)
    expect(list.map((li) => li.querySelector('.goals-list__name').textContent)).toEqual([
      'Em dia',
      'Atrasada',
      'Terceira',
    ])
    expect(list[1]).toHaveTextContent('Atrasada')
    expect(
      within(list[0]).getByRole('progressbar', { name: 'Progresso da meta Em dia' }),
    ).toHaveAttribute('aria-valuenow', '10')
    expect(list[0]).toHaveTextContent(/R\$\s100,00 de R\$\s1\.000,00/)
  })

  it('sem metas ativas convida a criar uma, e "Ver todas" leva às metas', () => {
    withRouter(<GoalsSummary goals={[goal('Concluída', 1000)]} today={TODAY} loading={false} />)

    expect(screen.getByText('Nenhuma meta ativa')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Criar meta' })).toHaveAttribute('href', '/metas?nova')
    expect(screen.getByRole('link', { name: 'Ver todas' })).toHaveAttribute('href', '/metas')
  })
})
