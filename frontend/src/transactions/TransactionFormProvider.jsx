import { useMemo, useState } from 'react'
import TransactionForm from './TransactionForm.jsx'
import { TransactionFormContext } from './TransactionFormContext.js'

/** Um único formulário de transação para o app inteiro: cabeçalho, tela de Transações e tabela. */
export default function TransactionFormProvider({ children }) {
  // undefined = fechado; null = nova transação; objeto = edição
  const [editing, setEditing] = useState(undefined)

  const value = useMemo(
    () => ({ openTransactionForm: (transaction = null) => setEditing(transaction) }),
    [],
  )

  return (
    <TransactionFormContext.Provider value={value}>
      {children}
      {editing !== undefined && (
        <TransactionForm
          key={editing?.id ?? 'nova'}
          transaction={editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </TransactionFormContext.Provider>
  )
}
