import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App.jsx'
import AuthProvider from '../auth/AuthProvider.jsx'
import { writeSession } from '../auth/session.js'
import ToastProvider from '../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../mocks/seed.js'
import { alertService, authService, billService } from '../services/index.js'
import { mockToken } from '../services/request.js'
import { addDays, today } from '../utils/date.js'
import { SEVERITY } from '../utils/finance/index.js'

function renderApp(path = '/') {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
  return user
}

const bell = () => screen.findByRole('button', { name: /^Alertas: \d+ ativos$/ })
const bellCount = async () => Number((await bell()).getAttribute('aria-label').match(/\d+/)[0])

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('alertService', () => {
  it('gera os alertas a partir dos dados, críticos primeiro', async () => {
    const alerts = await alertService.list()
    expect(alerts.length).toBeGreaterThan(0)
    const firstWarning = alerts.findIndex((a) => a.severity === SEVERITY.WARNING)
    expect(alerts.slice(firstWarning).every((a) => a.severity === SEVERITY.WARNING)).toBe(true)
    expect(alerts.map((a) => a.rule)).toContain('conta-vencida')
  })

  it('o alerta dispensado não volta enquanto a chave for a mesma', async () => {
    const [first] = await alertService.list()
    await alertService.dismiss(first.key)
    expect((await alertService.list()).some((a) => a.key === first.key)).toBe(false)
  })

  it('o alerta some quando a condição deixa de existir', async () => {
    const overdue = (await billService.list()).find((b) => !b.paidAt && b.dueDate < today())
    expect((await alertService.list()).some((a) => a.key.includes(overdue.id))).toBe(true)

    await billService.pay(overdue.id, { paidAt: today(), amount: overdue.amount })
    expect((await alertService.list()).some((a) => a.key.includes(overdue.id))).toBe(false)
  })
})

describe('alertas na tela', () => {
  it('o sino mostra quantos alertas estão ativos e abre a lista', async () => {
    const total = (await alertService.list()).length
    const user = renderApp('/transacoes')

    expect(await bellCount()).toBe(total)
    await user.click(await bell())
    const panel = screen.getByRole('region', { name: 'Painel de alertas' })
    expect(within(panel).getAllByRole('listitem')).toHaveLength(total)

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('region', { name: 'Painel de alertas' })).not.toBeInTheDocument()
    expect(await bell()).toHaveFocus()
  })

  it('dispensar tira o alerta do sino e do Dashboard', async () => {
    const [first] = await alertService.list()
    const total = await alertService.list().then((list) => list.length)
    const user = renderApp('/')
    const card = (await screen.findByRole('heading', { name: 'Alertas' })).closest('section')
    await waitFor(() => expect(within(card).getAllByRole('listitem')).toHaveLength(3))

    await user.click(within(card).getByRole('button', { name: `Dispensar alerta: ${first.title}` }))

    await waitFor(async () => expect(await bellCount()).toBe(total - 1))
    expect(within(card).queryByText(first.title)).not.toBeInTheDocument()
  })

  it('o link "Ver" leva à tela relacionada e fecha o painel', async () => {
    const user = renderApp('/transacoes')
    await user.click(await bell())
    const panel = screen.getByRole('region', { name: 'Painel de alertas' })
    const overdueItem = within(panel)
      .getByText(/Conta vencida/)
      .closest('li')

    await user.click(within(overdueItem).getByRole('link', { name: 'Ver' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Contas' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Painel de alertas' })).not.toBeInTheDocument()
  })

  it('sem alertas, mostra mensagem positiva', async () => {
    writeSession(
      await authService.register({ name: 'Bruno', email: 'b@x.com', password: '12345678' }),
    )
    const user = renderApp('/')

    expect(await screen.findByText('Tudo em ordem')).toBeInTheDocument()
    const emptyBell = await screen.findByRole('button', { name: 'Alertas: nenhum ativo' })
    await user.click(emptyBell)
    expect(
      within(screen.getByRole('region', { name: 'Painel de alertas' })).getByText('Tudo em ordem'),
    ).toBeInTheDocument()
  })

  it('uma conta vencendo amanhã gera alerta de atenção', async () => {
    await billService.create({
      type: 'PAGAR',
      description: 'Seguro',
      amount: 50,
      dueDate: addDays(today(), 1),
      categoryId: 'cat-outras-despesas',
    })
    const alerts = await alertService.list()
    expect(alerts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ title: 'Seguro vence em 1 dia', severity: SEVERITY.WARNING }),
      ]),
    )
  })
})
