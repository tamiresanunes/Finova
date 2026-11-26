import { useMemo, useState } from 'react'
import DeleteTransactionDialog from './DeleteTransactionDialog.jsx'
import TransactionForm from './TransactionForm.jsx'
import { TransactionFormContext } from './TransactionFormContext.js'

/**
 * Um único formulário de transação e uma única confirmação de exclusão para o app inteiro:
 * cabeçalho, tela de Transações e tabela usam os mesmos.
 */
export default function TransactionFormProvider({ children }) {
  // undefined = fechado; null = nova transação; objeto = edição
  const [editing, setEditing] = useState(undefined)
  const [deleting, setDeleting] = useState(null)

  const value = useMemo(
    () => ({
      openTransactionForm: (transaction = null) => setEditing(transaction),
      confirmDeleteTransaction: (transaction) => setDeleting(transaction),
    }),
    [],
  )

  return (
    <TransactionFormContext.Provider value={value}>
      {children}
      {editing !== undefined && (
        <TransactionForm
          key={`form-${editing?.id ?? 'nova'}`}
          transaction={editing}
          onClose={() => setEditing(undefined)}
          onDelete={() => setDeleting(editing)}
        />
      )}
      {deleting && (
        <DeleteTransactionDialog
          key={`delete-${deleting.id}`}
          transaction={deleting}
          onCancel={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null)
            // Se a exclusão veio do modal de edição, ele fecha junto
            setEditing((current) => (current?.id === deleting.id ? undefined : current))
          }}
        />
      )}
    </TransactionFormContext.Provider>
  )
}
