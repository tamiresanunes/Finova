import { useCallback, useEffect, useMemo, useState } from 'react'
import { transactionService } from '../../services/index.js'
import { filtersToQuery, readFilters } from './filterTransactions.js'

/**
 * Página da tabela de Transações, pedida ao serviço com os filtros da URL (INT03: o servidor
 * filtra, ordena e pagina). Ao mudar os filtros, a requisição anterior é cancelada; a página
 * mostrada continua na tela até a nova chegar.
 *
 * @param {string} queryString filtros da URL (`searchParams.toString()`)
 * @param {number} pageSize
 * @param {{ enabled: boolean, refreshKey: unknown }} options `refreshKey` muda depois de
 *   criar, editar ou excluir: a página é buscada de novo
 * @returns {{
 *   status: 'loading' | 'ready' | 'error',
 *   page: import('../../services/transactionService.js').TransactionPage | null,
 *   retry: () => void,
 * }}
 */
export function useTransactionPage(queryString, pageSize, { enabled, refreshKey }) {
  const [attempt, setAttempt] = useState(0)
  const request = useMemo(
    () => ({ queryString, pageSize, refreshKey, attempt }),
    [queryString, pageSize, refreshKey, attempt],
  )
  // Última resposta: de qual requisição veio, a página (fica na tela) e se falhou
  const [answer, setAnswer] = useState({ request: null, page: null, failed: false })

  useEffect(() => {
    if (!enabled) return undefined
    const controller = new AbortController()
    const query = filtersToQuery(readFilters(new URLSearchParams(request.queryString)), pageSize)
    transactionService
      .list({ ...query, signal: controller.signal })
      .then((page) => {
        if (!controller.signal.aborted) setAnswer({ request, page, failed: false })
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setAnswer((current) => ({ ...current, request, failed: true }))
        }
      })
    return () => controller.abort()
  }, [enabled, request, pageSize])

  const retry = useCallback(() => setAttempt((count) => count + 1), [])
  let status = 'ready'
  if (!enabled || answer.request !== request) status = 'loading'
  else if (answer.failed) status = 'error'
  return { status, page: answer.page, retry }
}
