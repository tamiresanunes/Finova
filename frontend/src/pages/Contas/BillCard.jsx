import Button from '../../components/Button/Button.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import { formatCurrency, formatDate } from '../../utils/format.js'

/**
 * Card de uma conta a pagar ou a receber.
 * @param {{ bill: object, category: object | undefined, onEdit: () => void, onDelete: () => void }} props
 */
export default function BillCard({ bill, category, onEdit, onDelete }) {
  const toPay = bill.type === 'PAGAR'

  return (
    <article className="bill-card" aria-labelledby={`conta-${bill.id}`}>
      <header className="bill-card__header">
        <span
          className={`bill-card__icon bill-card__icon--${toPay ? 'pay' : 'receive'}`}
          aria-hidden="true"
        >
          <Icon name={toPay ? 'trendingDown' : 'trendingUp'} size={18} />
        </span>
        {bill.recurring && (
          <span className="bill-card__recurring" title="Repete todo mês">
            <Icon name="repeat" size={14} label="Repete todo mês" />
          </span>
        )}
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

      <footer className="bill-card__footer">
        <span>
          {bill.paidAt
            ? `${toPay ? 'Paga' : 'Recebida'} em ${formatDate(bill.paidAt)}`
            : `Vence em ${formatDate(bill.dueDate)}`}
        </span>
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
