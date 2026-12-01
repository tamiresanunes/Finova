import { useState } from 'react'
import Button from '../Button/Button.jsx'
import EmptyState from '../EmptyState/EmptyState.jsx'

/**
 * Falha ao carregar dados: mensagem e botão "Tentar novamente".
 * @param {{ title?: string, onRetry: () => Promise<unknown> | void }} props
 */
export default function LoadError({ title = 'Não foi possível carregar os dados', onRetry }) {
  const [retrying, setRetrying] = useState(false)

  async function retry() {
    setRetrying(true)
    try {
      await onRetry()
    } catch {
      // A mensagem continua na tela; dá para tentar de novo
    } finally {
      setRetrying(false)
    }
  }

  return (
    <div role="alert">
      <EmptyState
        icon="alertCircle"
        title={title}
        description="Verifique sua conexão e tente de novo."
        action={
          <Button variant="secondary" loading={retrying} onClick={retry}>
            Tentar novamente
          </Button>
        }
      />
    </div>
  )
}
