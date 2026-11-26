import { useState } from 'react'
import Button from '../../components/Button/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { billService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { formatCurrency } from '../../utils/format.js'
import BillCard from './BillCard.jsx'
import BillForm from './BillForm.jsx'
import './ContasPage.css'

/** RF25: cadastrar, editar e excluir contas a pagar e a receber. */
export default function ContasPage() {
  const { status, bills, categories, mutate, reload } = useData()
  const toast = useToast()
  // undefined = fechado; null = nova conta; objeto = edição
  const [editing, setEditing] = useState(undefined)
  const [deleting, setDeleting] = useState(null)
  const [removing, setRemoving] = useState(false)
  const categoryById = new Map(categories.map((c) => [c.id, c]))

  async function confirmDelete() {
    setRemoving(true)
    try {
      await mutate(() => billService.remove(deleting.id))
      toast.success('Conta excluída.')
      setDeleting(null)
    } catch {
      toast.error('Não foi possível excluir a conta. Tente novamente.')
    } finally {
      setRemoving(false)
    }
  }

  const newButton = (
    <Button icon={<Icon name="plus" size={18} />} onClick={() => setEditing(null)}>
      Nova conta
    </Button>
  )

  let content
  if (status === 'loading') {
    content = (
      <div className="bills-grid" aria-busy="true" aria-label="Carregando contas">
        {[1, 2, 3, 4].map((key) => (
          <Skeleton key={key} variant="rect" height={170} />
        ))}
      </div>
    )
  } else if (status === 'error') {
    content = (
      <EmptyState
        icon="alertCircle"
        title="Não foi possível carregar as contas"
        action={
          <Button variant="secondary" onClick={() => reload().catch(() => {})}>
            Tentar novamente
          </Button>
        }
      />
    )
  } else if (bills.length === 0) {
    content = (
      <EmptyState
        icon="bills"
        title="Nenhuma conta cadastrada"
        description="Cadastre contas a pagar e a receber para não perder nenhum vencimento."
        action={newButton}
      />
    )
  } else {
    content = (
      <div className="bills-grid">
        {bills.map((bill) => (
          <BillCard
            key={bill.id}
            bill={bill}
            category={categoryById.get(bill.categoryId)}
            onEdit={() => setEditing(bill)}
            onDelete={() => setDeleting(bill)}
          />
        ))}
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Contas"
        subtitle="Organize suas contas a pagar e a receber"
        actions={newButton}
      />
      {content}

      {editing !== undefined && (
        <BillForm
          key={editing?.id ?? 'nova'}
          bill={editing}
          onClose={() => setEditing(undefined)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir conta?"
        message={deleting ? `"${deleting.description}" · ${formatCurrency(deleting.amount)}` : ''}
        confirmLabel="Excluir"
        tone="danger"
        loading={removing}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      >
        {deleting?.paidAt && (
          <p className="bills-delete-note">
            Esta conta já foi {deleting.type === 'PAGAR' ? 'paga' : 'recebida'}. A transação criada
            no {deleting.type === 'PAGAR' ? 'pagamento' : 'recebimento'} continua no seu extrato.
          </p>
        )}
      </ConfirmDialog>
    </>
  )
}
