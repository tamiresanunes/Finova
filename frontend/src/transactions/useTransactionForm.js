import { useContext } from 'react'
import { TransactionFormContext } from './TransactionFormContext.js'

/**
 * Abre o formulário de transação ou a confirmação de exclusão de qualquer tela.
 *
 * @returns {{
 *   openTransactionForm: (transaction?: object) => void,
 *   confirmDeleteTransaction: (transaction: object) => void,
 * }}  `openTransactionForm()` sem argumento abre "Nova transação"; com uma transação abre a edição
 */
export function useTransactionForm() {
  const context = useContext(TransactionFormContext)
  if (!context)
    throw new Error('useTransactionForm precisa estar dentro de <TransactionFormProvider>.')
  return context
}
