import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import StatCard from '../../components/StatCard/StatCard.jsx'
import { addMonths } from '../../utils/date.js'
import {
  GOAL_STATUS,
  calcBalance,
  calcGoalStatus,
  calcMonthTotals,
} from '../../utils/finance/index.js'
import { formatCurrency, formatPercent } from '../../utils/format.js'

/** Valor escondido pela preferência "Ocultar saldos". */
const HiddenValue = () => (
  <>
    <span aria-hidden="true">R$ •••••</span>
    <span className="sr-only">Valor oculto</span>
  </>
)

/** Variação em relação ao mês anterior; null quando o mês anterior não tem valor. */
function variationOf(current, previous) {
  if (!previous) return null
  return ((current - previous) / previous) * 100
}

function Variation({ value, upIsGood, partial }) {
  const base = partial ? 'mesmo período do mês anterior' : 'mês anterior'
  if (value === null) return <p className="stat-card__note">Sem dados no {base}</p>
  const good = value === 0 ? null : value > 0 === upIsGood
  const tone = good === null ? '' : good ? 'text-income' : 'text-expense'
  return (
    <p className="stat-card__note">
      <span className={tone}>
        {value > 0 ? '+' : ''}
        {formatPercent(value, 1)}
      </span>{' '}
      vs {base}
    </p>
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
 * Com `hideValues` (preferência "Ocultar saldos") os valores em reais ficam escondidos.
 * @param {{
 *   transactions: object[], goals: object[], month: string, today: string, loading: boolean,
 *   hideValues?: boolean,
 * }} props
 */
export default function SummaryCards({ transactions, goals, month, today, loading, hideValues }) {
  if (loading) {
    return (
      <div className="summary-cards" aria-busy="true" aria-label="Carregando resumo">
        {[1, 2, 3, 4].map((key) => (
          <div key={key} className="stat-card">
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
  // Mês em andamento: compara com o mês anterior só até o mesmo dia, para não dar "−100%" no dia 1º
  const partial = month === today.slice(0, 7)
  const previous = calcMonthTotals(transactions, addMonths(`${month}-01`, -1).slice(0, 7), {
    untilDay: partial ? Number(today.slice(8, 10)) : 31,
  })
  const goalsProgress = activeGoalsProgress(goals, today)
  const money = (value) => (hideValues ? <HiddenValue /> : formatCurrency(value))

  return (
    <div className="summary-cards">
      <StatCard label="Saldo atual" icon="budget" tone="primary">
        <p
          className={`text-display stat-card__balance ${balance < 0 && !hideValues ? 'text-expense' : ''}`}
        >
          {money(balance)}
        </p>
        <p className="stat-card__note">Considera todas as transações</p>
      </StatCard>

      <StatCard label="Receitas" icon="trendingUp" tone="success">
        <p className="text-value">{money(current.income)}</p>
        <Variation
          value={variationOf(current.income, previous.income)}
          upIsGood
          partial={partial}
        />
      </StatCard>

      <StatCard label="Despesas" icon="trendingDown" tone="danger">
        <p className="text-value">{money(current.expense)}</p>
        <Variation
          value={variationOf(current.expense, previous.expense)}
          upIsGood={false}
          partial={partial}
        />
      </StatCard>

      <StatCard label="Metas" icon="target" tone="warning">
        <p className="text-value">
          {goalsProgress.count > 0 ? formatPercent(goalsProgress.percent) : '—'}
        </p>
        <p className="stat-card__note">
          {goalsProgress.count === 0
            ? 'Nenhuma meta ativa'
            : `guardado de ${goalsProgress.count} ${goalsProgress.count === 1 ? 'meta ativa' : 'metas ativas'}`}
        </p>
      </StatCard>
    </div>
  )
}
