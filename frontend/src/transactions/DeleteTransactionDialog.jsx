import { useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog/ConfirmDialog.jsx'
import { useToast } from '../components/Toast/useToast.js'
import { transactionService } from '../services/index.js'
import { useData } from '../store/useData.js'
import { formatCurrency, formatDate } from '../utils/format.js'
import './DeleteTransactionDialog.css'

/** O que mais muda ao excluir a transação (RN22.3 e RN22.4), para avisar antes de confirmar. */
function sideEffectOf(transaction, { categories, bills }) {
  const bill = bills.find((candidate) => candidate.transactionId === transaction.id)
  if (bill) {
    const action = bill.type === 'PAGAR' ? 'pagamento' : 'recebimento'
    return `Ela é o ${action} da conta "${bill.description}", que voltará para Pendente.`
  }
  const isGoal = categories.some((c) => c.id === transaction.categoryId && c.isSystem)
  if (isGoal) {
    const kind = transaction.type === 'SAIDA' ? 'aporte' : 'resgate'
    return `Ela é um ${kind} em meta: o ${kind} também será removido e o valor acumulado da meta será recalculado.`
  }
  return null
}

/**
 * Confirmação de exclusão de uma transação (RF22).
 * @param {{ transaction: object, onCancel: () => void, onDeleted: () => void }} props
 */
export default function DeleteTransactionDialog({ transaction, onCancel, onDeleted }) {
  const data = useData()
  const toast = useToast()
  const [deleting, setDeleting] = useState(false)
  const sideEffect = sideEffectOf(transaction, data)
  const sign = transaction.type === 'ENTRADA' ? '+' : '−'

  async function handleConfirm() {
    setDeleting(true)
    try {
      await data.mutate(() => transactionService.remove(transaction.id))
      toast.success('Transação excluída.')
      onDeleted()
    } catch {
      setDeleting(false)
      toast.error('Não foi possível excluir a transação. Tente novamente.')
    }
  }

  return (
    <ConfirmDialog
      open
      title="Excluir transação?"
      message="Esta ação não pode ser desfeita."
      confirmLabel="Excluir"
      tone="danger"
      loading={deleting}
      onConfirm={handleConfirm}
      onCancel={onCancel}
    >
      <dl className="delete-transaction__summary">
        <div>
          <dt>Descrição</dt>
          <dd>{transaction.description}</dd>
        </div>
        <div>
          <dt>Data</dt>
          <dd>{formatDate(transaction.date)}</dd>
        </div>
        <div>
          <dt>Valor</dt>
          <dd>
            {sign}
            {formatCurrency(transaction.amount)}
          </dd>
        </div>
      </dl>
      {sideEffect && <p className="delete-transaction__warning">{sideEffect}</p>}
    </ConfirmDialog>
  )
}
