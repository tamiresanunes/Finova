import Badge from '../../components/Badge/Badge.jsx'
import Button from '../../components/Button/Button.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import { diffDays } from '../../utils/date.js'
import { BILL_STATUS } from '../../utils/finance/index.js'
import { formatCurrency, formatDate } from '../../utils/format.js'

const DUE_SOON_DAYS = 3

function statusBadge(status, toPay) {
  if (status === BILL_STATUS.PAID) return { tone: 'success', label: toPay ? 'Paga' : 'Recebida' }
  if (status === BILL_STATUS.OVERDUE) return { tone: 'danger', label: 'Vencida' }
  return { tone: 'neutral', label: 'Pendente' }
}

function dueText(bill, status, today) {
  const toPay = bill.type === 'PAGAR'
  if (status === BILL_STATUS.PAID) {
    return `${toPay ? 'Paga' : 'Recebida'} em ${formatDate(bill.paidAt)}`
  }
  const days = diffDays(today, bill.dueDate)
  if (days < 0) return `Venceu há ${-days} ${days === -1 ? 'dia' : 'dias'}`
  if (days === 0) return 'Vence hoje'
  if (days <= DUE_SOON_DAYS) return `Vence em ${days} ${days === 1 ? 'dia' : 'dias'}`
  return `Vence em ${formatDate(bill.dueDate)}`
}

/**
 * Card de uma conta a pagar ou a receber, com o status (RN26.2).
 * @param {{
 *   bill: object, status: string, category: object | undefined, today: string,
 *   onPay: () => void, onEdit: () => void, onDelete: () => void,
 * }} props
 */
export default function BillCard({ bill, status, category, today, onPay, onEdit, onDelete }) {
  const toPay = bill.type === 'PAGAR'
  const badge = statusBadge(status, toPay)
  const overdue = status === BILL_STATUS.OVERDUE
  const dueSoon = status === BILL_STATUS.PENDING && diffDays(today, bill.dueDate) <= DUE_SOON_DAYS

  return (
    <article
      className={`bill-card ${overdue ? 'bill-card--overdue' : ''}`}
      aria-labelledby={`conta-${bill.id}`}
    >
      <header className="bill-card__header">
        <span
          className={`bill-card__icon bill-card__icon--${toPay ? 'pay' : 'receive'}`}
          aria-hidden="true"
        >
          <Icon name={toPay ? 'trendingDown' : 'trendingUp'} size={18} />
        </span>
        <span className="bill-card__tags">
          {bill.recurring && (
            <span className="bill-card__recurring" title="Repete todo mês">
              <Icon name="repeat" size={14} label="Repete todo mês" />
            </span>
          )}
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </span>
      </header>

      <div>
        <h2 id={`conta-${bill.id}`} className="bill-card__title">
          {bill.description}
        </h2>
        <p className="bill-card__meta">
          {toPay ? 'A pagar' : 'A receber'} · {category?.name ?? '—'}
        </p>
      </div>

      <p className={`bill-card__amount ${toPay ? 'text-expense' : 'text-income'}`}>
        {formatCurrency(bill.amount)}
      </p>

      <p
        className={`bill-card__due ${overdue ? 'bill-card__due--overdue' : ''} ${dueSoon ? 'bill-card__due--soon' : ''}`}
      >
        <Icon name={overdue ? 'alertCircle' : 'bills'} size={14} />
        {dueText(bill, status, today)}
      </p>

      <footer className="bill-card__footer">
        {status !== BILL_STATUS.PAID ? (
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon name="checkCircle" size={16} />}
            aria-label={`${toPay ? 'Marcar como paga' : 'Marcar como recebida'}: ${bill.description}`}
            onClick={onPay}
          >
            {toPay ? 'Marcar como paga' : 'Marcar como recebida'}
          </Button>
        ) : (
          <span />
        )}
        <span className="bill-card__actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<Icon name="pencil" size={16} />}
            aria-label={`Editar conta ${bill.description}`}
            onClick={onEdit}
          />
          <Button
            variant="ghost"
            size="sm"
            className="bill-card__delete"
            icon={<Icon name="trash" size={16} />}
            aria-label={`Excluir conta ${bill.description}`}
            onClick={onDelete}
          />
        </span>
      </footer>
    </article>
  )
}
