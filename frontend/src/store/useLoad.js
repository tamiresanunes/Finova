import { useCallback, useEffect, useMemo, useState } from 'react'

/**
 * Carrega dados de um bloco da tela, com estado próprio: cada bloco carrega em paralelo, e um
 * que falha não derruba os outros (INT04). Busca de novo quando `load` muda (memorize com
 * `useCallback`) ou quando `refreshKey` muda (ex.: o `changes` do estado global, depois de
 * qualquer alteração). Enquanto a nova resposta não chega, os dados anteriores continuam na tela.
 *
 * @template T
 * @param {() => Promise<T>} load
 * @param {unknown} [refreshKey]
 * @returns {{ status: 'loading' | 'ready' | 'error', data: T | undefined, retry: () => void }}
 */
export function useLoad(load, refreshKey) {
  const [attempt, setAttempt] = useState(0)
  const request = useMemo(() => ({ load, attempt, refreshKey }), [load, attempt, refreshKey])
  // Última resposta: de qual requisição veio, os dados e se falhou
  const [answer, setAnswer] = useState({ request: null, data: undefined, failed: false })

  useEffect(() => {
    let active = true
    request
      .load()
      .then((data) => active && setAnswer({ request, data, failed: false }))
      .catch(() => active && setAnswer((current) => ({ ...current, request, failed: true })))
    return () => {
      active = false
    }
  }, [request])

  const retry = useCallback(() => setAttempt((count) => count + 1), [])
  let status = 'ready'
  if (answer.request !== request) status = 'loading'
  else if (answer.failed) status = 'error'
  return { status, data: answer.data, retry }
}
