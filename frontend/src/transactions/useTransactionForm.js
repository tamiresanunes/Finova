import { useContext } from 'react'
import { TransactionFormContext } from './TransactionFormContext.js'

/**
 * Abre o formulário de transação de qualquer tela.
 *
 * @returns {{ openTransactionForm: (transaction?: object) => void }}
 *   sem argumento abre "Nova transação"; com uma transação abre a edição
 */
export function useTransactionForm() {
  const context = useContext(TransactionFormContext)
  if (!context)
    throw new Error('useTransactionForm precisa estar dentro de <TransactionFormProvider>.')
  return context
}
