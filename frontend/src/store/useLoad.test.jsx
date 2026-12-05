import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useLoad } from './useLoad.js'

// Promessa resolvida pelo teste, para ver o estado enquanto a resposta não chega
function deferred() {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

describe('useLoad', () => {
  it('outro período (load diferente) não mostra os dados antigos enquanto carrega (#121)', async () => {
    const december = deferred()
    const november = deferred()
    const loads = { dez: () => december.promise, nov: () => november.promise }
    const { result, rerender } = renderHook(({ month }) => useLoad(loads[month], 0), {
      initialProps: { month: 'dez' },
    })
    await act(() => december.resolve({ income: 5000 }))
    expect(result.current).toMatchObject({ status: 'ready', data: { income: 5000 } })

    rerender({ month: 'nov' })
    expect(result.current).toMatchObject({ status: 'loading', data: undefined })

    await act(() => november.resolve({ income: 4200 }))
    expect(result.current).toMatchObject({ status: 'ready', data: { income: 4200 } })
  })

  it('busca de novo pelo refreshKey mantém os dados na tela até a nova resposta', async () => {
    const first = deferred()
    const second = deferred()
    const answers = [first.promise, second.promise]
    let calls = 0
    const load = () => answers[calls++]
    const { result, rerender } = renderHook(({ changes }) => useLoad(load, changes), {
      initialProps: { changes: 0 },
    })
    await act(() => first.resolve({ income: 5000 }))

    rerender({ changes: 1 })
    expect(result.current).toMatchObject({ status: 'loading', data: { income: 5000 } })

    await act(() => second.resolve({ income: 5100 }))
    expect(result.current).toMatchObject({ status: 'ready', data: { income: 5100 } })
  })
})
