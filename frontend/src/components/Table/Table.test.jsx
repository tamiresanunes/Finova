import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Table from './Table.jsx'

const data = [
  { id: 1, descricao: 'Supermercado', valor: 245.3 },
  { id: 2, descricao: 'Aluguel', valor: 1800 },
  { id: 3, descricao: 'Café', valor: 12 },
]

const columns = [
  { key: 'descricao', header: 'Descrição', sortable: true },
  { key: 'valor', header: 'Valor', sortable: true, align: 'right', defaultDirection: 'desc' },
  {
    key: 'acoes',
    header: 'Ações',
    render: (row) => <button type="button">Editar {row.descricao}</button>,
  },
]

function firstColumnTexts() {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)
}

describe('Table', () => {
  it('mostra cabeçalho, linhas e a legenda para leitores de tela', () => {
    render(<Table columns={columns} data={data} caption="Transações" />)
    expect(screen.getByRole('table', { name: 'Transações' })).toBeInTheDocument()
    expect(screen.getAllByRole('columnheader')).toHaveLength(3)
    expect(screen.getAllByRole('row')).toHaveLength(4)
  })

  it('renderiza ações nas linhas', async () => {
    render(<Table columns={columns} data={data} caption="Transações" />)
    expect(screen.getByRole('button', { name: 'Editar Aluguel' })).toBeInTheDocument()
  })

  it('ordena ao clicar no cabeçalho e inverte no segundo clique', async () => {
    render(<Table columns={columns} data={data} caption="Transações" />)
    const header = screen.getByRole('columnheader', { name: /Descrição/ })

    await userEvent.click(within(header).getByRole('button'))
    expect(firstColumnTexts()).toEqual(['Aluguel', 'Café', 'Supermercado'])
    expect(header).toHaveAttribute('aria-sort', 'ascending')

    await userEvent.click(within(header).getByRole('button'))
    expect(firstColumnTexts()).toEqual(['Supermercado', 'Café', 'Aluguel'])
    expect(header).toHaveAttribute('aria-sort', 'descending')
  })

  it('respeita a direção padrão da coluna e ordena números como números', async () => {
    render(<Table columns={columns} data={data} caption="Transações" />)
    await userEvent.click(screen.getByRole('button', { name: /Valor/ }))
    expect(firstColumnTexts()).toEqual(['Aluguel', 'Supermercado', 'Café'])
  })

  it('no modo controlado avisa a nova ordenação e não reordena sozinha', async () => {
    const onSortChange = vi.fn()
    render(
      <Table
        columns={columns}
        data={data}
        caption="Transações"
        sort={{ key: 'descricao', direction: 'asc' }}
        onSortChange={onSortChange}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: /Descrição/ }))
    expect(onSortChange).toHaveBeenCalledWith({ key: 'descricao', direction: 'desc' })
    expect(firstColumnTexts()).toEqual(['Supermercado', 'Aluguel', 'Café'])
  })

  it('mostra a mensagem de vazio', () => {
    render(<Table columns={columns} data={[]} caption="Transações" empty="Sem transações" />)
    expect(screen.getByText('Sem transações')).toBeInTheDocument()
  })
})

describe('Table no celular', () => {
  it('cada célula leva o nome da coluna, usado na versão em cards', () => {
    render(
      <Table
        caption="Teste"
        columns={[
          { key: 'name', header: 'Nome' },
          { key: 'actions', header: <span className="sr-only">Ações</span> },
          { key: 'total', header: <strong>Total</strong>, label: 'Total' },
        ]}
        data={[{ id: 1, name: 'Ana', actions: '…', total: 10 }]}
      />,
    )
    const cells = screen.getAllByRole('cell')
    expect(cells.map((cell) => cell.getAttribute('data-label'))).toEqual(['Nome', '', 'Total'])
  })
})
