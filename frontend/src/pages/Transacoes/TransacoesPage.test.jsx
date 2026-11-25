import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import AuthProvider from '../../auth/AuthProvider.jsx'
import { writeSession } from '../../auth/session.js'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import { DEMO_USER } from '../../mocks/seed.js'
import { authService } from '../../services/index.js'
import { mockToken } from '../../services/request.js'

function renderPage() {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/transacoes']}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
  return user
}

const signInAsDemo = () =>
  writeSession({ user: { id: DEMO_USER.id, name: DEMO_USER.name }, token: mockToken(DEMO_USER.id) })

const bodyRows = async () => {
  const table = await screen.findByRole('table', { name: 'Transações' })
  return within(table).getAllByRole('row').slice(1)
}

const toISO = (brDate) => brDate.split('/').reverse().join('-')

describe('tabela de transações', () => {
  it('mostra skeleton enquanto carrega', async () => {
    signInAsDemo()
    renderPage()
    expect(screen.getByLabelText('Carregando transações')).toBeInTheDocument()
    await screen.findByRole('table', { name: 'Transações' })
  })

  it('tem as colunas pedidas e 20 linhas da mais recente para a mais antiga', async () => {
    signInAsDemo()
    renderPage()
    const rows = await bodyRows()
    const headers = screen.getAllByRole('columnheader').map((th) => th.textContent)

    expect(headers).toEqual(['Data', 'Descrição', 'Categoria', 'Tipo', 'Valor', 'Ações'])
    expect(rows).toHaveLength(20)
    const dates = rows.map((row) => toISO(within(row).getAllByRole('cell')[0].textContent))
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it('receitas com + e despesas com −, cada uma na sua cor', async () => {
    signInAsDemo()
    renderPage()
    await bodyRows()

    const income = screen.getAllByText(/^\+R\$/)[0]
    const expense = screen.getAllByText(/^−R\$/)[0]
    expect(income).toHaveClass('text-income')
    expect(expense).toHaveClass('text-expense')
  })

  it('pagina de 20 em 20 e mostra o total de registros', async () => {
    signInAsDemo()
    const user = renderPage()
    await bodyRows()
    const pagination = screen.getByRole('navigation', { name: 'Paginação' })
    const total = Number(pagination.textContent.match(/de (\d+) transações/)[1])
    expect(pagination).toHaveTextContent(`1–20 de ${total} transações`)

    await user.click(within(pagination).getByRole('button', { name: 'Próxima página' }))
    expect(pagination).toHaveTextContent(`21–40 de ${total} transações`)
    expect(within(pagination).getByRole('button', { name: 'Página anterior' })).toBeEnabled()
  })

  it('editar pela linha abre o formulário preenchido', async () => {
    signInAsDemo()
    const user = renderPage()
    const [firstRow] = await bodyRows()
    const description = within(firstRow).getAllByRole('cell')[1].textContent

    await user.click(within(firstRow).getByRole('button', { name: /^Editar/ }))
    const dialog = screen.getByRole('dialog', { name: 'Editar transação' })
    expect(within(dialog).getByLabelText('Descrição')).toHaveValue(description)
  })

  it('excluir pela linha pede confirmação e tira a linha da tabela', async () => {
    signInAsDemo()
    const user = renderPage()
    const [firstRow] = await bodyRows()
    const deleteButton = within(firstRow).getByRole('button', { name: /^Excluir/ })
    const label = deleteButton.getAttribute('aria-label')

    await user.click(deleteButton)
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }),
    )

    await screen.findByText('Transação excluída.')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: label })).not.toBeInTheDocument(),
    )
  })

  it('sem transações, mostra a mensagem e o botão para cadastrar', async () => {
    writeSession(
      await authService.register({ name: 'Bruno', email: 'b@x.com', password: '12345678' }),
    )
    const user = renderPage()

    expect(await screen.findByText('Nenhuma transação ainda')).toBeInTheDocument()
    const buttons = screen.getAllByRole('button', { name: 'Nova transação' })
    await user.click(buttons[buttons.length - 1])
    expect(screen.getByRole('dialog', { name: 'Nova transação' })).toBeInTheDocument()
  })
})
