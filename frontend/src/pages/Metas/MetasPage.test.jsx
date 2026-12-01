import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../../mocks/seed.js'
import { authService, goalService, transactionService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'
import { addDays, addMonths, today } from '../../utils/date.js'

function renderPage(path = '/metas') {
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

const goalCard = (name) => screen.getByRole('heading', { name }).closest('article')
const stat = (label) => screen.getByRole('heading', { name: label }).closest('article')

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('tela de metas', () => {
  it('mostra o resumo e, por padrão, só as metas ativas', async () => {
    renderPage()
    await screen.findByRole('heading', { name: 'Reserva de emergência' })

    expect(stat('Metas ativas')).toHaveTextContent('2')
    expect(stat('Concluídas')).toHaveTextContent('1')
    expect(screen.queryByRole('heading', { name: 'Curso de inglês' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ativas' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('o card mostra progresso, quanto falta, prazo e status', async () => {
    renderPage()
    const card = (await screen.findByRole('heading', { name: 'Viagem de férias' })).closest(
      'article',
    )
    expect(card).toHaveTextContent('Atrasada')
    expect(card).toHaveTextContent('9%')
    expect(card).toHaveTextContent(/R\$\s800,00 \/ R\$\s9\.000,00/)
    expect(card).toHaveTextContent(/Faltam R\$\s8\.200,00/)
    expect(card).toHaveTextContent('dias restantes')
    expect(within(card).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '9')
  })

  it('o filtro mostra concluídas ou todas', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Reserva de emergência' })

    await user.click(screen.getByRole('button', { name: 'Concluídas' }))
    expect(goalCard('Curso de inglês')).toHaveTextContent('Concluída')
    expect(screen.queryByRole('heading', { name: 'Reserva de emergência' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Todas' }))
    expect(screen.getByRole('heading', { name: 'Curso de inglês' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Reserva de emergência' })).toBeInTheDocument()
  })

  it('o atalho "?nova" (do Dashboard) já abre o formulário de nova meta', async () => {
    const user = renderPage('/metas?nova')
    const dialog = await screen.findByRole('dialog', { name: 'Nova meta' })

    await user.click(within(dialog).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('cria uma meta com valor já guardado, que vira aporte manual', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Reserva de emergência' })
    await user.click(screen.getByRole('button', { name: 'Nova meta' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova meta' })

    await user.type(within(dialog).getByLabelText('Nome da meta'), 'Bicicleta')
    await user.type(within(dialog).getByLabelText('Valor alvo'), '200000')
    await user.type(within(dialog).getByLabelText('Já guardado'), '50000')
    fireEvent.change(within(dialog).getByLabelText('Prazo'), {
      target: { value: addMonths(today(), 6) },
    })
    await user.click(within(dialog).getByRole('button', { name: 'Criar meta' }))

    expect(await screen.findByText('Meta criada.')).toBeInTheDocument()
    expect(goalCard('Bicicleta')).toHaveTextContent('25%')
    const created = (await goalService.list()).find((g) => g.name === 'Bicicleta')
    expect(await goalService.listContributions(created.id)).toEqual([
      expect.objectContaining({ amount: 500, source: 'MANUAL' }),
    ])
  })

  it('não aceita prazo no passado nem valor alvo zero', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Reserva de emergência' })
    await user.click(screen.getByRole('button', { name: 'Nova meta' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova meta' })

    await user.type(within(dialog).getByLabelText('Nome da meta'), 'Antiga')
    fireEvent.change(within(dialog).getByLabelText('Prazo'), {
      target: { value: addDays(today(), -1) },
    })
    await user.click(within(dialog).getByRole('button', { name: 'Criar meta' }))

    expect(within(dialog).getByLabelText('Valor alvo')).toHaveAccessibleDescription(
      'Informe um valor maior que zero.',
    )
    expect(within(dialog).getByLabelText('Prazo')).toHaveAccessibleDescription(
      'O prazo não pode estar no passado.',
    )
  })

  it('não aceita valor já guardado maior que o valor alvo', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Reserva de emergência' })
    await user.click(screen.getByRole('button', { name: 'Nova meta' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova meta' })

    await user.type(within(dialog).getByLabelText('Nome da meta'), 'Notebook')
    await user.type(within(dialog).getByLabelText('Valor alvo'), '500000')
    await user.type(within(dialog).getByLabelText('Já guardado'), '600000')
    fireEvent.change(within(dialog).getByLabelText('Prazo'), {
      target: { value: addMonths(today(), 6) },
    })
    await user.click(within(dialog).getByRole('button', { name: 'Criar meta' }))

    expect(within(dialog).getByLabelText('Já guardado')).toHaveAccessibleDescription(
      'O valor já guardado não pode passar do valor alvo.',
    )
    expect((await goalService.list()).some((g) => g.name === 'Notebook')).toBe(false)
  })

  it('edita uma meta com o formulário preenchido', async () => {
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Reserva de emergência' })
    await user.click(screen.getByRole('button', { name: 'Editar meta Reserva de emergência' }))
    const dialog = screen.getByRole('dialog', { name: 'Editar meta' })

    expect(within(dialog).getByLabelText('Nome da meta')).toHaveValue('Reserva de emergência')
    expect(within(dialog).queryByLabelText('Já guardado')).not.toBeInTheDocument()

    await user.clear(within(dialog).getByLabelText('Nome da meta'))
    await user.type(within(dialog).getByLabelText('Nome da meta'), 'Reserva')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }))

    expect(await screen.findByRole('heading', { name: 'Reserva' })).toBeInTheDocument()
  })

  it('excluir avisa que as transações dos aportes continuam e mantém elas', async () => {
    const reserve = (await goalService.list()).find((g) => g.name === 'Reserva de emergência')
    const linked = (await goalService.listContributions(reserve.id)).find((c) => c.transactionId)
    const user = renderPage()
    await screen.findByRole('heading', { name: 'Reserva de emergência' })

    await user.click(screen.getByRole('button', { name: 'Excluir meta Reserva de emergência' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Excluir meta?' })
    expect(dialog).toHaveTextContent('transações dos aportes continuam no seu extrato')
    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    expect(await screen.findByText('Meta excluída.')).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'Reserva de emergência' }),
      ).not.toBeInTheDocument(),
    )
    await expect(transactionService.get(linked.transactionId)).resolves.toBeTruthy()
  })

  it('sem metas, convida a criar a primeira', async () => {
    writeSession(
      await authService.register({ name: 'Bruno', email: 'b@x.com', password: '12345678' }),
    )
    const user = renderPage()

    expect(await screen.findByText('Crie sua primeira meta')).toBeInTheDocument()
    const buttons = screen.getAllByRole('button', { name: 'Nova meta' })
    await user.click(buttons[1])
    expect(screen.getByRole('dialog', { name: 'Nova meta' })).toBeInTheDocument()
  })
})
