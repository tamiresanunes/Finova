import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useCallback } from 'react'
import Card from '../../components/Card/Card.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { dashboardService } from '../../services/index.js'
import { useLoad } from '../../store/useLoad.js'
import { addMonths, formatMonth } from '../../utils/date.js'
import { formatCurrency } from '../../utils/format.js'
import { compactNumber, formatShortMonth } from './chartFormat.js'

const MONTHS = 6
const CHART_HEIGHT = 260

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const { month, income, expense } = payload[0].payload
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__title">{formatMonth(month)}</p>
      <dl>
        <div>
          <dt>Receitas</dt>
          <dd className="text-income">{formatCurrency(income)}</dd>
        </div>
        <div>
          <dt>Despesas</dt>
          <dd className="text-expense">{formatCurrency(expense)}</dd>
        </div>
      </dl>
    </div>
  )
}

/**
 * Receitas e despesas lado a lado nos últimos 6 meses, terminando no mês escolhido no Dashboard
 * (GET /dashboard/evolution).
 * @param {{ month: string, changes: number }} props
 */
export default function IncomeExpenseChart({ month, changes }) {
  const from = addMonths(`${month}-01`, -(MONTHS - 1)).slice(0, 7)
  const evolution = useLoad(
    useCallback(() => dashboardService.evolution({ from, to: month }), [from, month]),
    changes,
  )
  const data = evolution.data ?? []
  const hasMovement = data.some((item) => item.income > 0 || item.expense > 0)

  let content
  if (evolution.status === 'error') {
    content = <LoadError title="Não foi possível carregar o gráfico" onRetry={evolution.retry} />
  } else if (!evolution.data) {
    content = <Skeleton variant="rect" height={CHART_HEIGHT} />
  } else if (!hasMovement) {
    content = (
      <EmptyState
        compact
        icon="reports"
        title="Sem movimentações nos últimos meses"
        description="As receitas e despesas de cada mês aparecem aqui."
      />
    )
  } else {
    content = (
      <figure
        className="dashboard-chart"
        aria-label={`Receitas e despesas de ${formatMonth(data[0].month)} a ${formatMonth(month)}`}
      >
        <ResponsiveContainer
          width="100%"
          height={CHART_HEIGHT}
          initialDimension={{ width: 500, height: CHART_HEIGHT }}
        >
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="4 4" vertical={false} />
            <XAxis
              dataKey="month"
              tickFormatter={formatShortMonth}
              tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={compactNumber}
              tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={48}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--color-bg-secondary)' }} />
            <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: 13 }} />
            <Bar
              dataKey="income"
              name="Receitas"
              fill="var(--color-success)"
              radius={[4, 4, 0, 0]}
              maxBarSize={18}
            />
            <Bar
              dataKey="expense"
              name="Despesas"
              fill="var(--color-danger)"
              radius={[4, 4, 0, 0]}
              maxBarSize={18}
            />
          </BarChart>
        </ResponsiveContainer>
      </figure>
    )
  }

  return (
    <Card title="Receitas vs despesas" titleAs="h2">
      {content}
    </Card>
  )
}
