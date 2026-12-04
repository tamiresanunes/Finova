import { useCallback } from 'react'
import LoadError from '../../components/LoadError/LoadError.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import StatCard from '../../components/StatCard/StatCard.jsx'
import { dashboardService, transactionService } from '../../services/index.js'
import { useLoad } from '../../store/useLoad.js'
import { addMonths } from '../../utils/date.js'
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
function activeGoalsProgress(goals) {
  const target = goals.reduce((sum, goal) => sum + goal.targetAmount, 0)
  const saved = goals.reduce((sum, goal) => sum + Math.max(goal.accumulated, 0), 0)
  return { count: goals.length, percent: target > 0 ? (saved / target) * 100 : 0 }
}

const pad = (value) => String(value).padStart(2, '0')

/**
 * Saldo e totais do mês (GET /dashboard/summary) e os do mês anterior para a variação.
 * Mês em andamento: compara com o mês anterior só até o mesmo dia, para não dar "−100%" no
 * dia 1º; esses totais vêm da listagem de transações com o período (`totals`).
 */
async function loadSummary(month, today) {
  const previousMonth = addMonths(`${month}-01`, -1).slice(0, 7)
  const partial = month === today.slice(0, 7)
  const [year, monthNumber] = previousMonth.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const untilDay = partial ? Math.min(Number(today.slice(8, 10)), lastDay) : lastDay

  const [summary, previous] = await Promise.all([
    dashboardService.summary({ month }),
    transactionService.list({
      from: `${previousMonth}-01`,
      to: `${previousMonth}-${pad(untilDay)}`,
      pageSize: 1,
    }),
  ])
  return {
    balance: summary.balance,
    income: summary.monthIncome,
    expense: summary.monthExpense,
    previous: previous.totals,
    partial,
  }
}

const skeletonCard = (key) => (
  <div key={key} className="stat-card" aria-busy="true">
    <Skeleton width="40%" />
    <Skeleton height={36} />
    <Skeleton width="60%" />
  </div>
)

/**
 * RF01 e RF02: saldo atual (todas as transações), receitas e despesas do mês escolhido
 * e o progresso das metas ativas. Busca os próprios dados; as metas vêm da página (o bloco de
 * metas usa as mesmas).
 * Com `hideValues` (preferência "Ocultar saldos") os valores em reais ficam escondidos.
 * @param {{
 *   month: string, today: string, changes: number, hideValues?: boolean,
 *   goals: ReturnType<typeof useLoad>,
 * }} props
 */
export default function SummaryCards({ month, today, changes, hideValues, goals }) {
  const summary = useLoad(
    useCallback(() => loadSummary(month, today), [month, today]),
    changes,
  )
  const money = (value) => (hideValues ? <HiddenValue /> : formatCurrency(value))

  if (summary.status === 'error') {
    return <LoadError title="Não foi possível carregar o resumo" onRetry={summary.retry} />
  }
  const data = summary.data

  let goalsCard
  if (goals.status === 'error') {
    goalsCard = (
      <StatCard label="Metas" icon="target" tone="warning">
        <p className="text-value">—</p>
        <p className="stat-card__note">Não foi possível carregar as metas</p>
      </StatCard>
    )
  } else if (!goals.data) {
    goalsCard = skeletonCard('metas')
  } else {
    const progress = activeGoalsProgress(goals.data)
    goalsCard = (
      <StatCard label="Metas" icon="target" tone="warning">
        <p className="text-value">{progress.count > 0 ? formatPercent(progress.percent) : '—'}</p>
        <p className="stat-card__note">
          {progress.count === 0
            ? 'Nenhuma meta ativa'
            : `guardado de ${progress.count} ${progress.count === 1 ? 'meta ativa' : 'metas ativas'}`}
        </p>
      </StatCard>
    )
  }

  if (!data) {
    return (
      <div className="summary-cards" role="status" aria-busy="true" aria-label="Carregando resumo">
        {[1, 2, 3].map(skeletonCard)}
        {goalsCard}
      </div>
    )
  }

  return (
    <div className="summary-cards">
      <StatCard label="Saldo atual" icon="budget" tone="primary">
        <p
          className={`text-display stat-card__balance ${data.balance < 0 && !hideValues ? 'text-expense' : ''}`}
        >
          {money(data.balance)}
        </p>
        <p className="stat-card__note">Considera todas as transações</p>
      </StatCard>

      <StatCard label="Receitas" icon="trendingUp" tone="success">
        <p className="text-value">{money(data.income)}</p>
        <Variation
          value={variationOf(data.income, data.previous.income)}
          upIsGood
          partial={data.partial}
        />
      </StatCard>

      <StatCard label="Despesas" icon="trendingDown" tone="danger">
        <p className="text-value">{money(data.expense)}</p>
        <Variation
          value={variationOf(data.expense, data.previous.expense)}
          upIsGood={false}
          partial={data.partial}
        />
      </StatCard>

      {goalsCard}
    </div>
  )
}
