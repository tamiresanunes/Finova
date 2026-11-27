import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// Com todos os testes em paralelo, salvar e recarregar os dados simulados pode passar de 1 s (o padrão)
configure({ asyncUtilTimeout: 5000 })

afterEach(() => {
  cleanup()
  globalThis.localStorage?.clear() // não existe nos testes com ambiente node
})
