import { Link } from 'react-router'
import Card from '../../components/Card/Card.jsx'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { PATHS } from '../../routes/paths.js'
import { dashboardService } from '../../services/index.js'
import { useLoad } from '../../store/useLoad.js'
import { useTransactionForm } from '../../transactions/useTransactionForm.js'
import { formatCurrency, formatDate } from '../../utils/format.js'

const LIMIT = 5
const loadRecent = () => dashboardService.recent({ limit: LIMIT })

/**
 * RF05: as 5 transações mais recentes (RN05.1 e RN05.2), de qualquer mês, vindas de
 * GET /dashboard/recent com o nome e a cor da categoria.
 * @param {{ changes: number }} props
 */
export default function RecentTransactions({ changes }) {
  const { openTransactionForm } = useTransactionForm()
  const recentLoad = useLoad(loadRecent, changes)
  const recent = recentLoad.data ?? []

  let content
  if (recentLoad.status === 'error') {
    content = (
      <LoadError title="Não foi possível carregar as transações" onRetry={recentLoad.retry} />
    )
  } else if (!recentLoad.data) {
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
          const { category } = t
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
