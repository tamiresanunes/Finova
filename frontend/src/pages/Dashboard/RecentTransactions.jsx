import { Link } from 'react-router'
import Card from '../../components/Card/Card.jsx'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { PATHS } from '../../routes/paths.js'
import { useTransactionForm } from '../../transactions/useTransactionForm.js'
import { formatCurrency, formatDate } from '../../utils/format.js'

const LIMIT = 5

/**
 * RF05: as 5 transações mais recentes (RN05.1 e RN05.2), de qualquer mês.
 * @param {{ transactions: object[], categories: object[], loading: boolean }} props
 */
export default function RecentTransactions({ transactions, categories, loading }) {
  const { openTransactionForm } = useTransactionForm()
  const categoryById = new Map(categories.map((c) => [c.id, c]))
  const recent = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, LIMIT)

  let content
  if (loading) {
    content = <Skeleton height={36} lines={LIMIT} />
  } else if (recent.length === 0) {
    content = (
      <EmptyState
        compact
        title="Nenhuma transação ainda"
        description="Cadastre a primeira receita ou despesa para começar."
        action={
          <Button size="sm" variant="secondary" onClick={() => openTransactionForm()}>
            Nova transação
          </Button>
        }
      />
    )
  } else {
    content = (
      <ul className="recent-list">
        {recent.map((t) => {
          const category = categoryById.get(t.categoryId)
          const isIncome = t.type === 'ENTRADA'
          return (
            <li key={t.id} className="recent-list__item">
              <span
                className="recent-list__dot"
                style={{ backgroundColor: category?.color }}
                aria-hidden="true"
              />
              <div className="recent-list__text">
                <span className="recent-list__description">{t.description}</span>
                <span className="recent-list__meta">
                  {category?.name ?? '—'} · {formatDate(t.date)}
                </span>
              </div>
              <span className={`recent-list__value ${isIncome ? 'text-income' : 'text-expense'}`}>
                {isIncome ? '+' : '−'}
                {formatCurrency(t.amount)}
              </span>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <Card
      title="Últimas transações"
      titleAs="h2"
      actions={<Link to={PATHS.transacoes}>Ver todas</Link>}
    >
      {content}
    </Card>
  )
}
