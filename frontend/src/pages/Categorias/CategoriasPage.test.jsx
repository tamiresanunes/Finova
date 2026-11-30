import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../../mocks/seed.js'
import { categoryService, transactionService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'
import { today } from '../../utils/date.js'

function renderApp(path = '/configuracoes/categorias') {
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

const group = async (title) =>
  (await screen.findByRole('heading', { name: title })).closest('section')
const names = (section) =>
  within(section)
    .getAllByRole('listitem')
    .map((li) => li.querySelector('.category-row__name').textContent)

beforeEach(() =>
  writeSession({
    user: { id: DEMO_USER.id, name: DEMO_USER.name },
    token: mockToken(DEMO_USER.id),
  }),
)

describe('gerenciar categorias', () => {
  it('lista separada em receitas e despesas; as padrão não podem ser alteradas', async () => {
    renderApp()

    expect(names(await group('Receitas'))).toEqual([
      'Freelance',
      'Outras receitas',
      'Salário',
      'Vendas',
    ])
    const expenses = await group('Despesas')
    expect(names(expenses)).toContain('Moradia')
    expect(within(expenses).getAllByText('Padrão').length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /^Editar categoria/ })).not.toBeInTheDocument()
    expect(names(await group('Do sistema'))).toEqual(['Metas/Reserva'])
  })

  it('cria uma categoria com nome, tipo e cor', async () => {
    const user = renderApp()
    await group('Despesas')
    await user.click(screen.getByRole('button', { name: 'Nova categoria' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova categoria' })

    await user.type(within(dialog).getByLabelText('Nome'), 'Pets')
    await user.click(within(dialog).getByLabelText('Rosa'))
    await user.click(within(dialog).getByRole('button', { name: 'Criar categoria' }))

    expect(await screen.findByText('Categoria criada.')).toBeInTheDocument()
    expect(names(await group('Despesas'))).toContain('Pets')
    const created = (await categoryService.list()).find((c) => c.name === 'Pets')
    expect(created).toMatchObject({ type: 'SAIDA', color: '#ec4899', isDefault: false })
  })

  it('não deixa repetir nome no mesmo tipo', async () => {
    const user = renderApp()
    await group('Despesas')
    await user.click(screen.getByRole('button', { name: 'Nova categoria' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova categoria' })

    await user.type(within(dialog).getByLabelText('Nome'), 'lazer')
    await user.click(within(dialog).getByRole('button', { name: 'Criar categoria' }))
    expect(
      await within(dialog).findByText('Já existe uma categoria com esse nome e tipo.'),
    ).toBeInTheDocument()
  })

  it('edita e exclui categorias criadas pelo usuário', async () => {
    await categoryService.create({ name: 'Pets', type: 'SAIDA', color: '#ec4899' })
    const user = renderApp()
    await group('Despesas')

    await user.click(screen.getByRole('button', { name: 'Editar categoria Pets' }))
    const dialog = screen.getByRole('dialog', { name: 'Editar categoria' })
    expect(within(dialog).getByLabelText('Despesa')).toBeDisabled()
    await user.clear(within(dialog).getByLabelText('Nome'))
    await user.type(within(dialog).getByLabelText('Nome'), 'Animais')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }))
    await waitFor(async () => expect(names(await group('Despesas'))).toContain('Animais'))

    await user.click(screen.getByRole('button', { name: 'Excluir categoria Animais' }))
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }),
    )
    expect(await screen.findByText('Categoria excluída.')).toBeInTheDocument()
    expect(names(await group('Despesas'))).not.toContain('Animais')
  })

  it('categoria em uso não é excluída e a mensagem diz quantos itens a usam', async () => {
    const pets = await categoryService.create({ name: 'Pets', type: 'SAIDA', color: '#ec4899' })
    const base = { type: 'SAIDA', amount: 50, date: today(), categoryId: pets.id }
    await transactionService.create({ ...base, description: 'Ração' })
    await transactionService.create({ ...base, description: 'Veterinário' })
    const user = renderApp()
    await group('Despesas')

    await user.click(screen.getByRole('button', { name: 'Excluir categoria Pets' }))
    const dialog = screen.getByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Esta categoria é usada em 2 itens.',
    )
    expect(names(await group('Despesas'))).toContain('Pets')
  })

  it('a categoria nova aparece na hora no formulário de transação', async () => {
    const user = renderApp()
    await group('Despesas')
    await user.click(screen.getByRole('button', { name: 'Nova categoria' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova categoria' })
    await user.type(within(dialog).getByLabelText('Nome'), 'Pets')
    await user.click(within(dialog).getByRole('button', { name: 'Criar categoria' }))
    await screen.findByText('Categoria criada.')

    await user.click(screen.getByRole('link', { name: 'Transações' }))
    await user.click(await screen.findByRole('button', { name: 'Nova transação' }))
    const form = screen.getByRole('dialog', { name: 'Nova transação' })
    const options = within(within(form).getByLabelText('Categoria')).getAllByRole('option')
    expect(options.map((o) => o.textContent)).toContain('Pets')
  })
})
