import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { writeSession } from '../auth/session.js'
import { setMockFailure } from '../mocks/db.js'
import { DEMO_USER } from '../mocks/seed.js'
import { mockToken } from '../services/request.js'
import { transactionService } from '../services/index.js'
import DataProvider from './DataProvider.jsx'
import { useData } from './useData.js'

// Duas "telas" diferentes lendo o mesmo estado global
function Counter() {
  const { status, transactions } = useData()
  return <p>{status === 'ready' ? `${transactions.length} transações` : status}</p>
}

function AddButton() {
  const { mutate } = useData()
  const add = () =>
    mutate(() =>
      transactionService.create({
        type: 'SAIDA',
        amount: 10,
        description: 'Café',
        date: '2026-11-20',
        categoryId: 'cat-alimentacao',
      }),
    )
  return <button onClick={add}>Adicionar</button>
}

beforeEach(() => writeSession({ user: { id: DEMO_USER.id }, token: mockToken(DEMO_USER.id) }))

describe('DataProvider', () => {
  it('carrega os dados e atualiza todas as telas depois de uma alteração', async () => {
    render(
      <DataProvider>
        <Counter />
        <AddButton />
      </DataProvider>,
    )
    expect(screen.getByText('loading')).toBeInTheDocument()

    const initial = Number((await screen.findByText(/transações$/)).textContent.split(' ')[0])
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar' }))
    expect(await screen.findByText(`${initial + 1} transações`)).toBeInTheDocument()
  })

  it('mostra erro quando o carregamento falha', async () => {
    setMockFailure(true)
    render(
      <DataProvider>
        <Counter />
      </DataProvider>,
    )
    expect(await screen.findByText('error')).toBeInTheDocument()
  })
})
