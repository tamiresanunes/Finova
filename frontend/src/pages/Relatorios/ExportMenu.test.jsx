import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ToastProvider from '../../components/Toast/ToastProvider.jsx'
import ExportMenu from './ExportMenu.jsx'

function renderMenu(onExport) {
  const user = userEvent.setup()
  render(
    <ToastProvider>
      <ExportMenu onExport={onExport} />
    </ToastProvider>,
  )
  return user
}

describe('botão Exportar', () => {
  it('mostra as opções PDF e CSV e exporta a escolhida', async () => {
    const onExport = vi.fn()
    const user = renderMenu(onExport)

    await user.click(screen.getByRole('button', { name: 'Exportar' }))
    expect(screen.getByRole('button', { name: /^PDF/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^CSV/ }))

    expect(onExport).toHaveBeenCalledWith('csv')
    expect(await screen.findByText('Relatório exportado em CSV.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^PDF/ })).not.toBeInTheDocument()
  })

  it('Esc fecha as opções', async () => {
    const user = renderMenu(vi.fn())
    await user.click(screen.getByRole('button', { name: 'Exportar' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: /^CSV/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exportar' })).toHaveFocus()
  })

  it('avisa quando a exportação falha', async () => {
    const user = renderMenu(vi.fn().mockRejectedValue(new Error('falhou')))
    await user.click(screen.getByRole('button', { name: 'Exportar' }))
    await user.click(screen.getByRole('button', { name: /^PDF/ }))
    expect(
      await screen.findByText('Não foi possível exportar o relatório. Tente novamente.'),
    ).toBeInTheDocument()
  })
})
