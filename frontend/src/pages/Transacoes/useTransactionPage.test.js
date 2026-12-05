import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { transactionService } from '../../services/index.js'
import { useTransactionPage } from './useTransactionPage.js'

const totals = { income: 0, expense: 0, balance: 0 }
const pageWith = (description) => ({
  items: [{ id: description, description }],
  total: 1,
  page: 1,
  pageSize: 20,
  totals,
})

afterEach(() => vi.restoreAllMocks())

describe('useTransactionPage (INT03)', () => {
  it('manda os filtros da URL para a listagem e devolve a página', async () => {
    const list = vi.spyOn(transactionService, 'list').mockResolvedValue(pageWith('Mercado'))
    const { result } = renderHook(() =>
      useTransactionPage('q=merc&tipo=SAIDA&pagina=2', 20, { enabled: true, refreshKey: 1 }),
    )

    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.page.items[0].description).toBe('Mercado')
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({ q: 'merc', type: 'SAIDA', page: 2, pageSize: 20 }),
    )
  })

  it('ao mudar a busca, cancela a requisição anterior e ignora a resposta dela', async () => {
    let resolveFirst
    const list = vi
      .spyOn(transactionService, 'list')
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce(pageWith('Mercado'))
    const { result, rerender } = renderHook(
      ({ query }) => useTransactionPage(query, 20, { enabled: true, refreshKey: 1 }),
      { initialProps: { query: 'q=me' } },
    )

    rerender({ query: 'q=mercado' })
    expect(list.mock.calls[0][0].signal.aborted).toBe(true)
    resolveFirst(pageWith('Resposta velha'))

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.page.items[0].description).toBe('Mercado')
  })

  it('busca de novo quando os dados mudam (refreshKey) e mostra erro com "tentar de novo"', async () => {
    const list = vi.spyOn(transactionService, 'list').mockRejectedValueOnce(new Error('falhou'))
    list.mockResolvedValue(pageWith('Mercado'))
    const { result, rerender } = renderHook(
      ({ key }) => useTransactionPage('', 20, { enabled: true, refreshKey: key }),
      { initialProps: { key: 1 } },
    )

    await waitFor(() => expect(result.current.status).toBe('error'))
    result.current.retry()
    await waitFor(() => expect(result.current.status).toBe('ready'))
    rerender({ key: 2 })
    await waitFor(() => expect(list).toHaveBeenCalledTimes(3))
  })
})
