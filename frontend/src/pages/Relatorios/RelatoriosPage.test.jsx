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
import { today } from '../../utils/date.js'
import { formatCurrency } from '../../utils/format.js'
import { PERIODS } from '../../utils/period.js'

function LocationProbe() {
  return <output data-testid="url">{useLocation().search}</output>
}

function renderPage(path = '/relatorios') {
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

const range = (value) => PERIODS.find((p) => p.value === value).range(today())
const money = (value) => formatCurrency(value).replace(/\s/g, ' ')
const stat = (label) => screen.getByRole('heading', { name: label }).closest('article')
const url = () => new URLSearchParams(screen.getByTestId('url').textContent)

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('relatório por categoria', () => {
  it('abre nos últimos 6 meses, com receitas, despesas e resultado', async () => {
    const { from, to } = range('ultimos-6-meses')
    const expected = await reportService.categories({ from, to })
    renderPage()

    await screen.findByRole('heading', { name: 'Resultado' })
    expect(screen.getByLabelText('Período')).toHaveValue('ultimos-6-meses')
    expect(stat('Receitas')).toHaveTextContent(money(expected.totals.income))
    expect(stat('Despesas')).toHaveTextContent(money(expected.totals.expense))
    expect(stat('Resultado')).toHaveTextContent(money(expected.totals.result))
  })

  it('tabela de despesas com categoria, total, % e quantidade, da maior para a menor', async () => {
    const { from, to } = range('ultimos-6-meses')
    const { expenses } = await reportService.categories({ from, to })
    renderPage()

    const table = await screen.findByRole('table', { name: 'Despesas por categoria' })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(expenses.length)
    const first = within(rows[0])
      .getAllByRole('cell')
      .map((cell) => cell.textContent.replace(/\s/g, ' '))
    expect(first[0]).toBe(expenses[0].name)
    expect(first[1]).toBe(money(expenses[0].total))
    expect(first[3]).toBe(String(expenses[0].count))
    expect(screen.getByRole('table', { name: 'Receitas por categoria' })).toBeInTheDocument()
    expect(screen.getByRole('figure')).toHaveAccessibleName(/a maior é/)
  })

  it('trocar o atalho de período grava as datas na URL', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Resultado' })
    await user.selectOptions(screen.getByLabelText('Período'), 'Mês passado')

    const { from, to } = range('mes-passado')
    expect(url().get('de')).toBe(from)
    expect(url().get('ate')).toBe(to)
  })

  it('período personalizado não aceita data inicial depois da final', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Resultado' })
    await user.selectOptions(screen.getByLabelText('Período'), 'Personalizado')

    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2000-01-01' } })
    expect(screen.getByLabelText('Até')).toHaveAccessibleDescription(
      'A data final precisa ser igual ou depois da inicial.',
    )
    expect(screen.queryByRole('heading', { name: 'Resultado' })).not.toBeInTheDocument()
  })

  it('abre no período da URL e mostra mensagem quando não há transações', async () => {
    renderPage('/relatorios?de=2020-01-01&ate=2020-01-31')
    expect(await screen.findByText('Nenhuma transação neste período')).toBeInTheDocument()
    expect(screen.getByLabelText('Período')).toHaveValue('personalizado')
  })
})
