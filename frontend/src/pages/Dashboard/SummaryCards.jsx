import Icon from '../../components/Icon/Icon.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { addMonths } from '../../utils/date.js'
import {
  GOAL_STATUS,
  calcBalance,
  calcGoalStatus,
  calcMonthTotals,
} from '../../utils/finance/index.js'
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

/** Progresso somado das metas ativas: quanto já foi guardado de tudo o que falta juntar. */
function activeGoalsProgress(goals, today) {
  const active = goals.filter((goal) => calcGoalStatus(goal, today) !== GOAL_STATUS.COMPLETED)
  const target = active.reduce((sum, goal) => sum + goal.targetAmount, 0)
  const saved = active.reduce((sum, goal) => sum + Math.max(goal.accumulated, 0), 0)
  return { count: active.length, percent: target > 0 ? (saved / target) * 100 : 0 }
}

/**
 * RF01 e RF02: saldo atual (todas as transações), receitas e despesas do mês escolhido
 * e o progresso das metas ativas.
 * @param {{ transactions: object[], goals: object[], month: string, today: string, loading: boolean }} props
 */
export default function SummaryCards({ transactions, goals, month, today, loading }) {
  if (loading) {
    return (
      <div className="summary-cards" aria-busy="true" aria-label="Carregando resumo">
        {[1, 2, 3, 4].map((key) => (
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
  const goalsProgress = activeGoalsProgress(goals, today)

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

      <SummaryCard label="Metas" icon="target" tone="warning">
        <p className="text-value">
          {goalsProgress.count > 0 ? formatPercent(goalsProgress.percent) : '—'}
        </p>
        <p className="summary-card__note">
          {goalsProgress.count === 0
            ? 'Nenhuma meta ativa'
            : `guardado de ${goalsProgress.count} ${goalsProgress.count === 1 ? 'meta ativa' : 'metas ativas'}`}
        </p>
      </SummaryCard>
    </div>
  )
}
