import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ToastProvider from './ToastProvider.jsx'
import { useToast } from './useToast.js'

function Trigger() {
  const toast = useToast()
  return (
    <>
      <button type="button" onClick={() => toast.success('Transação salva.')}>
        Sucesso
      </button>
      <button
        type="button"
        onClick={() => toast.error('Não foi possível salvar.', { title: 'Erro' })}
      >
        Erro
      </button>
    </>
  )
}

function renderWithProvider() {
  return render(
    <ToastProvider>
      <Trigger />
    </ToastProvider>,
  )
}

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('mostra mensagem de sucesso como status', async () => {
    renderWithProvider()
    await userEvent.click(screen.getByRole('button', { name: 'Sucesso' }))
    expect(screen.getByRole('status')).toHaveTextContent('Transação salva.')
  })

  it('mostra mensagem de erro como alerta, com título', async () => {
    renderWithProvider()
    await userEvent.click(screen.getByRole('button', { name: 'Erro' }))
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Erro')
    expect(alert).toHaveTextContent('Não foi possível salvar.')
  })

  it('some sozinha depois de alguns segundos', async () => {
    renderWithProvider()
    await userEvent.click(screen.getByRole('button', { name: 'Sucesso' }))
    expect(screen.getByText('Transação salva.')).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(4100))

    expect(screen.queryByText('Transação salva.')).not.toBeInTheDocument()
  })

  it('erros ficam mais tempo na tela', async () => {
    renderWithProvider()
    await userEvent.click(screen.getByRole('button', { name: 'Erro' }))
    act(() => vi.advanceTimersByTime(4100))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(2000))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('pode ser fechada pelo botão', async () => {
    renderWithProvider()
    await userEvent.click(screen.getByRole('button', { name: 'Sucesso' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fechar mensagem' }))
    expect(screen.queryByText('Transação salva.')).not.toBeInTheDocument()
  })

  it('useToast fora do provider dá um erro claro', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Trigger />)).toThrow('useToast precisa estar dentro de <ToastProvider>.')
  })
})
