import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import ConfirmDialog from '../ConfirmDialog/ConfirmDialog.jsx'
import Modal from './Modal.jsx'

function ModalExample({ onClose = () => {} }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <Modal
        open={open}
        title="Nova transação"
        onClose={() => {
          setOpen(false)
          onClose()
        }}
        footer={<button type="button">Salvar</button>}
      >
        <input aria-label="Descrição" />
      </Modal>
    </>
  )
}

describe('Modal', () => {
  it('não aparece quando fechado', () => {
    render(<Modal open={false} title="Teste" onClose={() => {}} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('abre com título acessível e foca o primeiro elemento', async () => {
    render(<ModalExample />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(screen.getByRole('dialog', { name: 'Nova transação' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus()
  })

  it('fecha com Esc e devolve o foco ao botão que abriu', async () => {
    const onClose = vi.fn()
    render(<ModalExample onClose={onClose} />)
    const opener = screen.getByRole('button', { name: 'Abrir' })
    await userEvent.click(opener)

    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('mantém o foco dentro com Tab e Shift+Tab', async () => {
    render(<ModalExample />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    const close = screen.getByRole('button', { name: 'Fechar' })
    const input = screen.getByLabelText('Descrição')
    const save = screen.getByRole('button', { name: 'Salvar' })

    await userEvent.tab()
    expect(input).toHaveFocus()
    await userEvent.tab()
    expect(save).toHaveFocus()
    await userEvent.tab()
    expect(close).toHaveFocus() // voltou ao início
    await userEvent.tab({ shift: true })
    expect(save).toHaveFocus() // foi para o fim
  })

  it('fecha pelo botão Fechar e clicando fora', async () => {
    const onClose = vi.fn()
    render(<ModalExample onClose={onClose} />)

    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(onClose).toHaveBeenCalledTimes(1)

    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    await userEvent.click(document.querySelector('.modal-overlay'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('trava a rolagem da página enquanto está aberto', async () => {
    render(<ModalExample />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(document.body.style.overflow).toBe('hidden')
    await userEvent.keyboard('{Escape}')
    expect(document.body.style.overflow).toBe('')
  })
})

describe('ConfirmDialog', () => {
  function renderConfirm(props = {}) {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <ConfirmDialog
        open
        title="Excluir transação?"
        message="Supermercado · R$ 245,30"
        confirmLabel="Excluir"
        tone="danger"
        onConfirm={onConfirm}
        onCancel={onCancel}
        {...props}
      />,
    )
    return { onConfirm, onCancel }
  }

  it('é um alerta com título e mensagem, e foca o botão Cancelar', () => {
    renderConfirm()
    const dialog = screen.getByRole('alertdialog', { name: 'Excluir transação?' })
    expect(dialog).toHaveAccessibleDescription('Supermercado · R$ 245,30')
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus()
  })

  it('confirma e cancela', async () => {
    const { onConfirm, onCancel } = renderConfirm()
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('Esc cancela', async () => {
    const { onCancel } = renderConfirm()
    await userEvent.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('enquanto carrega, não deixa cancelar nem confirmar de novo', async () => {
    const { onConfirm, onCancel } = renderConfirm({ loading: true })
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeDisabled()
    await userEvent.keyboard('{Escape}')
    expect(onCancel).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('aberto sobre outro modal, o Esc fecha só o de cima', async () => {
    const closeModal = vi.fn()
    const cancelConfirm = vi.fn()
    render(
      <>
        <Modal open title="Editar" onClose={closeModal}>
          <p>Formulário</p>
        </Modal>
        <ConfirmDialog open title="Descartar?" onConfirm={() => {}} onCancel={cancelConfirm} />
      </>,
    )
    await userEvent.keyboard('{Escape}')
    expect(cancelConfirm).toHaveBeenCalledOnce()
    expect(closeModal).not.toHaveBeenCalled()
  })
})
