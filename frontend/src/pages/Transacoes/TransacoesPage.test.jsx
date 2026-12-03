import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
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
    // Um botão no topo da página e outro na mensagem de lista vazia
    const buttons = screen.getAllByRole('button', { name: 'Nova transação' })
    expect(buttons).toHaveLength(2)
    await user.click(buttons[1])
    expect(screen.getByRole('dialog', { name: 'Nova transação' })).toBeInTheDocument()
  })
})

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="url">{location.search}</output>
}

function renderAt(path) {
  signInAsDemo()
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

const url = () => new URLSearchParams(screen.getByTestId('url').textContent)
const descriptionsInTable = async () =>
  (await bodyRows()).map((row) => within(row).getAllByRole('cell')[1].textContent)

describe('filtros, busca e ordenação', () => {
  it('a busca espera a digitação e vai para a URL', async () => {
    const user = renderAt('/transacoes')
    await bodyRows()
    await user.type(screen.getByRole('searchbox', { name: 'Buscar transação' }), 'SALARIO')

    expect(url().get('q')).toBeNull() // ainda esperando os 300 ms
    await waitFor(() => expect(url().get('q')).toBe('SALARIO'))
    const descriptions = await descriptionsInTable()
    expect(new Set(descriptions)).toEqual(new Set(['Salário']))
  })

  it('clicar no cabeçalho ordena e clicar de novo inverte', async () => {
    const user = renderAt('/transacoes')
    await bodyRows()
    const valueHeader = screen.getByRole('columnheader', { name: /Valor/ })
    expect(screen.getByRole('columnheader', { name: /Data/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    )

    await user.click(within(valueHeader).getByRole('button'))
    expect(valueHeader).toHaveAttribute('aria-sort', 'descending')
    expect(url().get('ordem')).toBe('valor')

    await user.click(within(valueHeader).getByRole('button'))
    expect(valueHeader).toHaveAttribute('aria-sort', 'ascending')
    expect(url().get('sentido')).toBe('asc')
  })

  it('Esc fecha a lista de categorias e devolve o foco', async () => {
    const user = renderAt('/transacoes')
    await bodyRows()
    const summary = screen.getByText('Todas as categorias', { selector: 'summary' })
    await user.click(summary)
    expect(summary.closest('details')).toHaveAttribute('open')

    await user.click(screen.getByLabelText('Lazer'))
    await user.keyboard('{Escape}')
    expect(summary.closest('details')).not.toHaveAttribute('open')
    expect(summary).toHaveFocus()
  })

  it('os filtros da URL são aplicados ao abrir a página', async () => {
    renderAt('/transacoes?tipo=ENTRADA&categorias=cat-salario')
    const rows = await bodyRows()
    expect(rows.every((row) => within(row).queryByText('Receita'))).toBe(true)
    expect(screen.getByLabelText('Tipo')).toHaveValue('ENTRADA')
    expect(screen.getByText('Salário', { selector: 'summary' })).toBeInTheDocument()
  })

  it('atalho de período grava as datas na URL', async () => {
    const user = renderAt('/transacoes')
    await bodyRows()
    await user.selectOptions(screen.getByLabelText('Período'), 'Este ano')

    const year = new Date().getFullYear()
    expect(url().get('de')).toBe(`${year}-01-01`)
    expect(url().get('ate')).toBe(`${year}-12-31`)
  })

  it('valor mínimo maior que o máximo mostra erro', async () => {
    renderAt('/transacoes?min=500&max=100')
    await bodyRows()
    expect(screen.getByLabelText('Valor máximo')).toHaveAccessibleDescription(
      'O valor máximo precisa ser maior que o mínimo.',
    )
  })

  it('sem resultado mostra mensagem própria, e "Limpar filtros" volta tudo', async () => {
    const user = renderAt('/transacoes?q=nada-com-isso&ordem=valor')
    expect(await screen.findByText('Nenhuma transação encontrada')).toBeInTheDocument()

    const [clearButton] = screen.getAllByRole('button', { name: 'Limpar filtros' })
    await user.click(clearButton)

    expect(await screen.findByRole('table', { name: 'Transações' })).toBeInTheDocument()
    expect(url().get('q')).toBeNull()
    expect(url().get('ordem')).toBe('valor') // a ordenação continua
    expect(screen.getByRole('searchbox', { name: 'Buscar transação' })).toHaveValue('')
  })
})

describe('totais acima dos filtros', () => {
  it('mostram receitas, despesas e saldo das transações listadas, seguindo os filtros', async () => {
    renderAt('/transacoes?tipo=ENTRADA')
    await bodyRows()
    const totals = screen.getByRole('region', { name: 'Totais das transações filtradas' })

    expect(
      within(totals).getByRole('heading', { name: 'Total de despesas' }).nextSibling,
    ).toHaveTextContent(/R\$\s0,00/)
    const income = within(totals).getByRole('heading', { name: 'Total de receitas' }).nextSibling
    const balance = within(totals).getByRole('heading', { name: 'Saldo' }).nextSibling
    expect(income.textContent).toBe(balance.textContent)
    expect(totals).toHaveTextContent('Considerando os filtros aplicados')
  })
})
