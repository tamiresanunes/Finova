import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../../mocks/seed.js'
import { budgetService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'
import { addMonths, formatMonth, monthOf, today } from '../../utils/date.js'

const thisMonth = monthOf(today())
const nextMonth = monthOf(addMonths(`${thisMonth}-01`, 1))

function renderPage(path = '/orcamento') {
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

const limitsCard = () =>
  screen.findByRole('region', { name: `Gastos de ${formatMonth(thisMonth)}` })
const field = (name) => screen.getByLabelText(`Limite de ${name}`)

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('orçamento mensal: definir limites', () => {
  it('mostra os limites do mês atual', async () => {
    renderPage()
    const card = await limitsCard()
    expect(within(card).getByText('Moradia')).toBeInTheDocument()
    expect(card).toHaveTextContent(/R\$\s2\.200,00/)
    expect(screen.getByRole('group', { name: 'Mês' })).toHaveTextContent(formatMonth(thisMonth))
  })

  it('a edição lista só categorias de despesa, sem Metas/Reserva', async () => {
    const user = renderPage()
    await limitsCard()
    await user.click(screen.getByRole('button', { name: 'Editar orçamento' }))

    expect(field('Educação')).toHaveValue('')
    expect(field('Moradia').value).toMatch(/2\.200,00/)
    expect(screen.queryByLabelText('Limite de Salário')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Limite de Metas/Reserva')).not.toBeInTheDocument()
  })

  it('salva novos limites e remove um limite', async () => {
    const user = renderPage()
    await limitsCard()
    await user.click(screen.getByRole('button', { name: 'Editar orçamento' }))

    await user.type(field('Educação'), '20000')
    await user.click(screen.getByRole('button', { name: 'Remover limite de Lazer' }))
    expect(field('Lazer')).toHaveValue('')
    await user.click(screen.getByRole('button', { name: 'Salvar orçamento' }))

    expect(await screen.findByText('Orçamento salvo.')).toBeInTheDocument()
    const { items } = await budgetService.get(thisMonth)
    expect(items.find((i) => i.category.id === 'cat-educacao')?.limit).toBe(200)
    expect(items.some((i) => i.category.id === 'cat-lazer')).toBe(false)
    // A tela busca de novo depois de salvar
    const card = await limitsCard()
    expect(within(card).getByText('Educação')).toBeInTheDocument()
  })

  it('mês sem orçamento convida a definir e pode copiar do mês anterior', async () => {
    const user = renderPage(`/orcamento?mes=${nextMonth}`)

    expect(
      await screen.findByText(`Nenhum orçamento em ${formatMonth(nextMonth)}`),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Copiar do mês anterior' }))

    expect(await screen.findByText('Orçamento copiado do mês anterior.')).toBeInTheDocument()
    expect(
      await screen.findByRole('region', { name: `Gastos de ${formatMonth(nextMonth)}` }),
    ).toHaveTextContent('Moradia')
    expect((await budgetService.get(nextMonth)).items).toHaveLength(
      (await budgetService.get(thisMonth)).items.length,
    )
  })

  it('copiar pede confirmação quando o mês já tem limites', async () => {
    const user = renderPage()
    await limitsCard()
    await user.click(screen.getByRole('button', { name: 'Copiar do mês anterior' }))

    const dialog = screen.getByRole('alertdialog', { name: 'Substituir o orçamento?' })
    await user.click(within(dialog).getByRole('button', { name: 'Copiar' }))

    // O mês anterior não tem orçamento nos dados de exemplo
    expect(
      await screen.findByText('O mês anterior não tem orçamento para copiar.'),
    ).toBeInTheDocument()
    await waitFor(async () =>
      expect((await budgetService.get(thisMonth)).items).not.toHaveLength(0),
    )
  })

  it('trocar o mês carrega os limites daquele mês', async () => {
    const user = renderPage()
    await limitsCard()
    await user.click(screen.getByRole('button', { name: 'Próximo mês' }))
    expect(
      await screen.findByText(`Nenhum orçamento em ${formatMonth(nextMonth)}`),
    ).toBeInTheDocument()
  })

  it('trocar o mês com limites não salvos pede para descartar', async () => {
    const user = renderPage()
    await limitsCard()
    await user.click(screen.getByRole('button', { name: 'Editar orçamento' }))
    await user.type(field('Educação'), '10000')

    await user.click(screen.getByRole('button', { name: 'Próximo mês' }))
    const dialog = screen.getByRole('alertdialog', {
      name: `Descartar as alterações de ${formatMonth(thisMonth)}?`,
    })
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(field('Educação')).toHaveValue('R$ 100,00')

    await user.click(screen.getByRole('button', { name: 'Próximo mês' }))
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Descartar' }),
    )
    expect(
      await screen.findByText(`Nenhum orçamento em ${formatMonth(nextMonth)}`),
    ).toBeInTheDocument()
  })

  it('sem mudanças, troca de mês direto mesmo durante a edição', async () => {
    const user = renderPage()
    await limitsCard()
    await user.click(screen.getByRole('button', { name: 'Editar orçamento' }))
    await user.click(screen.getByRole('button', { name: 'Próximo mês' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(
      await screen.findByText(`Nenhum orçamento em ${formatMonth(nextMonth)}`),
    ).toBeInTheDocument()
  })
})
