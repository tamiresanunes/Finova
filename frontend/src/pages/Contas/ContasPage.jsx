import { useState } from 'react'
import { useSearchParams } from 'react-router'
import Button from '../../components/Button/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import SegmentedControl from '../../components/SegmentedControl/SegmentedControl.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import StatCard from '../../components/StatCard/StatCard.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { billService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { useLoad } from '../../store/useLoad.js'
import { BILL_STATUS } from '../../utils/finance/index.js'
import { formatCurrency } from '../../utils/format.js'
import BillCard from './BillCard.jsx'
import BillForm from './BillForm.jsx'
import PayBillDialog from './PayBillDialog.jsx'
import './ContasPage.css'

const TABS = [
  { value: 'pagar', type: 'PAGAR', label: 'A pagar' },
  { value: 'receber', type: 'RECEBER', label: 'A receber' },
]

const loadSummary = () => billService.summary()

const STATUS_FILTERS = [
  { value: 'todas', label: 'Todas' },
  { value: 'pendentes', label: 'Pendentes', status: BILL_STATUS.PENDING },
  { value: 'vencidas', label: 'Vencidas', status: BILL_STATUS.OVERDUE },
  { value: 'pagas', label: 'Pagas', status: BILL_STATUS.PAID },
]

/**
 * RF25 a RF27: contas a pagar e a receber, com status, filtros e pagamento.
 * A aba e o filtro ficam na URL (?tipo=receber&status=vencidas).
 */
export default function ContasPage() {
  const { status, bills, categories, changes, mutate } = useData()
  // Totais calculados pela API, buscados de novo a cada alteração (ex.: pagar uma conta)
  const summary = useLoad(loadSummary, changes)
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  // undefined = fechado; null = nova conta; objeto = edição
  const [editing, setEditing] = useState(undefined)
  const [deleting, setDeleting] = useState(null)
  const [removing, setRemoving] = useState(false)
  const [paying, setPaying] = useState(null)
  const categoryById = new Map(categories.map((c) => [c.id, c]))

  const tab = TABS.find((t) => t.value === searchParams.get('tipo')) ?? TABS[0]
  const statusFilter =
    STATUS_FILTERS.find((f) => f.value === searchParams.get('status')) ?? STATUS_FILTERS[0]

  function setParam(name, value, fallback) {
    const next = new URLSearchParams(searchParams)
    if (value === fallback) next.delete(name)
    else next.set(name, value)
    setSearchParams(next, { replace: true })
  }

  // RN26.2 e RN27.2: o status vem com cada conta, e a lista já vem pelo vencimento
  const visible = bills.filter(
    (bill) =>
      bill.type === tab.type && (!statusFilter.status || bill.status === statusFilter.status),
  )
  // Enquanto o resumo carrega (ou se falhar), o card mostra um traço
  const total = (key) => (summary.data ? formatCurrency(summary.data[key]) : '—')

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
      <div className="bills-grid" role="status" aria-busy="true" aria-label="Carregando contas">
        {[1, 2, 3, 4].map((key) => (
          <Skeleton key={key} variant="rect" height={170} />
        ))}
      </div>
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
      <>
        <div className="bills-stats">
          <StatCard label="A pagar pendente" icon="trendingDown" tone="danger">
            <p className="text-value">{total('toPayPending')}</p>
          </StatCard>
          <StatCard label="A receber pendente" icon="trendingUp" tone="success">
            <p className="text-value">{total('toReceivePending')}</p>
          </StatCard>
          <StatCard label="Total vencido" icon="alertCircle" tone="warning">
            <p className="text-value text-expense">{total('overdue')}</p>
          </StatCard>
        </div>

        <div className="bills-toolbar">
          <SegmentedControl
            label="Tipo de conta"
            options={TABS}
            value={tab.value}
            onChange={(value) => setParam('tipo', value, 'pagar')}
          />
          <SegmentedControl
            label="Status"
            options={STATUS_FILTERS}
            value={statusFilter.value}
            onChange={(value) => setParam('status', value, 'todas')}
          />
        </div>

        {visible.length === 0 ? (
          <EmptyState
            compact
            icon="bills"
            title={
              statusFilter.status
                ? `Nenhuma conta ${tab.label.toLowerCase()} em "${statusFilter.label}"`
                : `Nenhuma conta ${tab.label.toLowerCase()}`
            }
            action={
              statusFilter.status ? (
                <Button variant="secondary" onClick={() => setParam('status', 'todas', 'todas')}>
                  Ver todas
                </Button>
              ) : (
                newButton
              )
            }
          />
        ) : (
          <div className="bills-grid">
            {visible.map((bill) => (
              <BillCard
                key={bill.id}
                bill={bill}
                category={categoryById.get(bill.categoryId)}
                onPay={() => setPaying(bill)}
                onEdit={() => setEditing(bill)}
                onDelete={() => setDeleting(bill)}
              />
            ))}
          </div>
        )}
      </>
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

      {paying && <PayBillDialog key={paying.id} bill={paying} onClose={() => setPaying(null)} />}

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
