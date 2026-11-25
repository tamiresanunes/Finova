import Icon from '../../components/Icon/Icon.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { addMonths } from '../../utils/date.js'
import { calcBalance, calcMonthTotals } from '../../utils/finance/index.js'
import { formatCurrency, formatPercent } from '../../utils/format.js'

/** Variação em relação ao mês anterior; null quando o mês anterior não tem valor. */
function variationOf(current, previous) {
  if (!previous) return null
  return ((current - previous) / previous) * 100
}

function Variation({ value, upIsGood }) {
  if (value === null) return <p className="summary-card__note">Sem dados no mês anterior</p>
  const good = value === 0 ? null : value > 0 === upIsGood
  const tone = good === null ? '' : good ? 'text-income' : 'text-expense'
  return (
    <p className="summary-card__note">
      <span className={tone}>
        {value > 0 ? '+' : ''}
        {formatPercent(value, 1)}
      </span>{' '}
      vs mês anterior
    </p>
  )
}

function SummaryCard({ label, icon, tone, children }) {
  return (
    <article className="summary-card">
      <header className="summary-card__header">
        <h2 className="summary-card__label">{label}</h2>
        <span className={`summary-card__icon summary-card__icon--${tone}`} aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
      </header>
      {children}
    </article>
  )
}

/**
 * RF01 e RF02: saldo atual (todas as transações) e receitas e despesas do mês escolhido.
 * @param {{ transactions: object[], month: string, loading: boolean }} props
 */
export default function SummaryCards({ transactions, month, loading }) {
  if (loading) {
    return (
      <div className="summary-cards" aria-busy="true" aria-label="Carregando resumo">
        {[1, 2, 3].map((key) => (
          <div key={key} className="summary-card">
            <Skeleton width="40%" />
            <Skeleton height={36} />
            <Skeleton width="60%" />
          </div>
        ))}
      </div>
    )
  }

  const balance = calcBalance(transactions)
  const current = calcMonthTotals(transactions, month)
  const previous = calcMonthTotals(transactions, addMonths(`${month}-01`, -1).slice(0, 7))

  return (
    <div className="summary-cards">
      <SummaryCard label="Saldo atual" icon="budget" tone="primary">
        <p className={`text-display summary-card__balance ${balance < 0 ? 'text-expense' : ''}`}>
          {formatCurrency(balance)}
        </p>
        <p className="summary-card__note">Considera todas as transações</p>
      </SummaryCard>

      <SummaryCard label="Receitas" icon="trendingUp" tone="success">
        <p className="text-value">{formatCurrency(current.income)}</p>
        <Variation value={variationOf(current.income, previous.income)} upIsGood />
      </SummaryCard>

      <SummaryCard label="Despesas" icon="trendingDown" tone="danger">
        <p className="text-value">{formatCurrency(current.expense)}</p>
        <Variation value={variationOf(current.expense, previous.expense)} upIsGood={false} />
      </SummaryCard>
    </div>
  )
}
