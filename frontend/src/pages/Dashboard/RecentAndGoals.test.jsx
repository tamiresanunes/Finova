import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dashboardService } from '../../services/index.js'
import TransactionFormProvider from '../../transactions/TransactionFormProvider.jsx'
import GoalsSummary from './GoalsSummary.jsx'
import RecentTransactions from './RecentTransactions.jsx'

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
const ready = (data) => ({ status: 'ready', data, retry: () => {} })

afterEach(() => vi.restoreAllMocks())

describe('últimas transações', () => {
  it('mostra as transações recentes da API, com a categoria de cada uma', async () => {
    // A API já devolve as 5 mais recentes, em ordem, com o nome e a cor da categoria
    const byId = new Map(categories.map((c) => [c.id, c]))
    const recent = [
      tx('2026-11-20', 'Mais nova', 'ENTRADA', 500),
      tx('2026-11-15', 'A'),
      tx('2026-11-10', 'B'),
      tx('2026-11-05', 'C'),
      tx('2026-11-01', 'Primeira'),
    ].map((t) => ({ ...t, category: byId.get(t.categoryId) }))
    vi.spyOn(dashboardService, 'recent').mockResolvedValue(recent)
    withRouter(<RecentTransactions changes={0} />)

    await screen.findByText('Mais nova')
    expect(dashboardService.recent).toHaveBeenCalledWith({ limit: 5 })
    const descriptions = items('Últimas transações').map(
      (li) => li.querySelector('.recent-list__description').textContent,
    )
    expect(descriptions).toEqual(['Mais nova', 'A', 'B', 'C', 'Primeira'])
    expect(items('Últimas transações')[0]).toHaveTextContent('Salário · 20/11/2026')
    expect(items('Últimas transações')[0]).toHaveTextContent(/\+R\$\s500,00/)
  })

  it('tem link "Ver todas" para a tela de transações', async () => {
    vi.spyOn(dashboardService, 'recent').mockResolvedValue([])
    withRouter(<RecentTransactions changes={0} />)
    expect(screen.getByRole('link', { name: 'Ver todas' })).toHaveAttribute('href', '/transacoes')
    expect(await screen.findByText('Nenhuma transação ainda')).toBeInTheDocument()
  })

  it('se falhar, mostra o erro só neste bloco', async () => {
    vi.spyOn(dashboardService, 'recent').mockRejectedValue(new Error('falhou'))
    withRouter(<RecentTransactions changes={0} />)
    expect(await screen.findByText('Não foi possível carregar as transações')).toBeInTheDocument()
  })
})

describe('metas no dashboard', () => {
  it('mostra até 3 metas ativas, com progresso e o status vindo da API', () => {
    const goals = [
      goal('Em dia', 100, { status: 'EM_DIA' }),
      goal('Atrasada', 0, { deadline: '2026-11-01', status: 'ATRASADA' }),
      goal('Terceira', 50, { status: 'EM_DIA' }),
      goal('Quarta', 20, { status: 'EM_DIA' }),
    ]
    withRouter(<GoalsSummary goals={ready(goals)} />)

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
    withRouter(<GoalsSummary goals={ready([])} />)

    expect(screen.getByText('Nenhuma meta ativa')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Criar meta' })).toHaveAttribute('href', '/metas?nova')
    expect(screen.getByRole('link', { name: 'Ver todas' })).toHaveAttribute('href', '/metas')
  })
})
