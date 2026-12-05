import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../../mocks/seed.js'
import { reportService, transactionService } from '../../services/index.js'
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
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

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

  it('período personalizado aceita até 24 meses, como a API', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Resultado' })
    await user.selectOptions(screen.getByLabelText('Período'), 'Personalizado')

    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2020-01-01' } })
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2022-01-01' } })
    expect(screen.getByLabelText('Até')).toHaveAccessibleDescription(
      'Escolha um período de até 24 meses.',
    )
  })

  it('se o relatório falha, mostra o erro com "Tentar novamente"', async () => {
    vi.spyOn(reportService, 'categories').mockRejectedValueOnce(new Error('falhou'))
    const user = renderPage()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível carregar o relatório')
    await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('heading', { name: 'Resultado' })).toBeInTheDocument()
  })

  it('o CSV traz todas as transações do período: busca todas as páginas (RN20.2)', async () => {
    const { from, to } = range('ultimos-6-meses')
    const blobs = []
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: (blob) => blobs.push(blob) && 'blob:relatorio',
      revokeObjectURL: () => {},
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vi.spyOn(transactionService, 'list')
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Resultado' })

    await user.click(screen.getByRole('button', { name: 'Exportar' }))
    await user.click(screen.getByRole('button', { name: /^CSV/ }))

    await vi.waitFor(() => expect(blobs).toHaveLength(1))
    expect(transactionService.list).toHaveBeenCalledWith({ from, to, pageSize: 0 })
    // Uma linha por transação, as mesmas que o relatório da tela somou
    const report = await reportService.categories({ from, to })
    const counted = [...report.expenses, ...report.incomes].reduce((sum, row) => sum + row.count, 0)
    const lines = (await blobs[0].text()).trim().split('\r\n')
    expect(lines).toHaveLength(counted + 1)
  })

  it('abre no período da URL e mostra mensagem quando não há transações', async () => {
    renderPage('/relatorios?de=2020-01-01&ate=2020-01-31')
    expect(await screen.findByText('Nenhuma transação neste período')).toBeInTheDocument()
    expect(screen.getByLabelText('Período')).toHaveValue('personalizado')
  })
})
