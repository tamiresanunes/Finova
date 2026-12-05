import { useCallback, useEffect, useMemo, useState } from 'react'

/**
 * Carrega dados de um bloco da tela, com estado próprio: cada bloco carrega em paralelo, e um
 * que falha não derruba os outros (INT04). Busca de novo quando `load` muda (memorize com
 * `useCallback`) ou quando `refreshKey` muda (ex.: o `changes` do estado global, depois de
 * qualquer alteração). Na busca pelo `refreshKey` (ou `retry`), os dados anteriores continuam na
 * tela até a nova resposta, sem piscar; quando `load` muda (outro mês ou período), `data` fica
 * vazio até chegar a resposta, para não mostrar valores de outro período (#121).
 *
 * @template T
 * @param {() => Promise<T>} load
 * @param {unknown} [refreshKey]
 * @returns {{ status: 'loading' | 'ready' | 'error', data: T | undefined, retry: () => void }}
 */
export function useLoad(load, refreshKey) {
  const [attempt, setAttempt] = useState(0)
  const request = useMemo(() => ({ load, attempt, refreshKey }), [load, attempt, refreshKey])
  // Última resposta: de qual requisição veio, os dados (e de qual `load`) e se falhou
  const [answer, setAnswer] = useState({
    request: null,
    data: undefined,
    dataLoad: null,
    failed: false,
  })

  useEffect(() => {
    let active = true
    request
      .load()
      .then((data) => active && setAnswer({ request, data, dataLoad: request.load, failed: false }))
      .catch(() => active && setAnswer((current) => ({ ...current, request, failed: true })))
    return () => {
      active = false
    }
  }, [request])

  const retry = useCallback(() => setAttempt((count) => count + 1), [])
  let status = 'ready'
  if (answer.request !== request) status = 'loading'
  else if (answer.failed) status = 'error'
  return { status, data: answer.dataLoad === load ? answer.data : undefined, retry }
}
