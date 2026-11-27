import { useState } from 'react'
import { useSearchParams } from 'react-router'
import Button from '../../components/Button/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import StatCard from '../../components/StatCard/StatCard.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { billService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { today } from '../../utils/date.js'
import { BILL_STATUS, calcBillStatus } from '../../utils/finance/index.js'
import { sumMoney } from '../../utils/finance/money.js'
import { formatCurrency } from '../../utils/format.js'
import BillCard from './BillCard.jsx'
import BillForm from './BillForm.jsx'
import PayBillDialog from './PayBillDialog.jsx'
import './ContasPage.css'

const TABS = [
  { value: 'pagar', type: 'PAGAR', label: 'A pagar' },
  { value: 'receber', type: 'RECEBER', label: 'A receber' },
]

const STATUS_FILTERS = [
  { value: 'todas', label: 'Todas' },
  { value: 'pendentes', label: 'Pendentes', status: BILL_STATUS.PENDING },
  { value: 'vencidas', label: 'Vencidas', status: BILL_STATUS.OVERDUE },
  { value: 'pagas', label: 'Pagas', status: BILL_STATUS.PAID },
]

function SegmentedFilter({ label, options, value, onChange }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="segmented__option"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/**
 * RF25 a RF27: contas a pagar e a receber, com status, filtros e pagamento.
 * A aba e o filtro ficam na URL (?tipo=receber&status=vencidas).
 */
export default function ContasPage() {
  const { status, bills, categories, mutate, reload } = useData()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  // undefined = fechado; null = nova conta; objeto = edição
  const [editing, setEditing] = useState(undefined)
  const [deleting, setDeleting] = useState(null)
  const [removing, setRemoving] = useState(false)
  const [paying, setPaying] = useState(null)
  const categoryById = new Map(categories.map((c) => [c.id, c]))
  const currentDay = today()

  const tab = TABS.find((t) => t.value === searchParams.get('tipo')) ?? TABS[0]
  const statusFilter =
    STATUS_FILTERS.find((f) => f.value === searchParams.get('status')) ?? STATUS_FILTERS[0]

  function setParam(name, value, fallback) {
    const next = new URLSearchParams(searchParams)
    if (value === fallback) next.delete(name)
    else next.set(name, value)
    setSearchParams(next, { replace: true })
  }

  // RN26.2 e RN27.2: status calculado e ordem pelo vencimento, as mais próximas primeiro
  const withStatus = bills
    .map((bill) => ({ bill, status: calcBillStatus(bill, currentDay) }))
    .sort((a, b) => a.bill.dueDate.localeCompare(b.bill.dueDate))
  const visible = withStatus.filter(
    (item) =>
      item.bill.type === tab.type && (!statusFilter.status || item.status === statusFilter.status),
  )
  const totalOf = (predicate) =>
    sumMoney(withStatus.filter(predicate).map((item) => item.bill.amount))
  const unpaid = (type) => (item) => item.bill.type === type && item.status !== BILL_STATUS.PAID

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
      <>
        <div className="bills-stats">
          <StatCard label="A pagar pendente" icon="trendingDown" tone="danger">
            <p className="text-value">{formatCurrency(totalOf(unpaid('PAGAR')))}</p>
          </StatCard>
          <StatCard label="A receber pendente" icon="trendingUp" tone="success">
            <p className="text-value">{formatCurrency(totalOf(unpaid('RECEBER')))}</p>
          </StatCard>
          <StatCard label="Total vencido" icon="alertCircle" tone="warning">
            <p className="text-value text-expense">
              {formatCurrency(totalOf((item) => item.status === BILL_STATUS.OVERDUE))}
            </p>
          </StatCard>
        </div>

        <div className="bills-toolbar">
          <SegmentedFilter
            label="Tipo de conta"
            options={TABS}
            value={tab.value}
            onChange={(value) => setParam('tipo', value, 'pagar')}
          />
          <SegmentedFilter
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
          />
        ) : (
          <div className="bills-grid">
            {visible.map((item) => (
              <BillCard
                key={item.bill.id}
                bill={item.bill}
                status={item.status}
                category={categoryById.get(item.bill.categoryId)}
                today={currentDay}
                onPay={() => setPaying(item.bill)}
                onEdit={() => setEditing(item.bill)}
                onDelete={() => setDeleting(item.bill)}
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
