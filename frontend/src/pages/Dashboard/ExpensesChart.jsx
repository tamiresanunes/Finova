import { useCallback } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import Card from '../../components/Card/Card.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { dashboardService } from '../../services/index.js'
import { useLoad } from '../../store/useLoad.js'
import { formatCurrency, formatPercent } from '../../utils/format.js'
import { groupSmallCategories } from './groupCategories.js'

const CHART_SIZE = 200

function SliceTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const { name, total, percent } = payload[0].payload
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__title">{name}</p>
      <p>
        {formatCurrency(total)} · {formatPercent(percent)}
      </p>
    </div>
  )
}

/**
 * RF04: divisão das despesas do mês por categoria, sem receitas nem "Metas/Reserva" (RN04.1 a RN04.3),
 * vinda de GET /dashboard/expenses-by-category.
 * @param {{ month: string, changes: number }} props
 */
export default function ExpensesChart({ month, changes }) {
  const expenses = useLoad(
    useCallback(() => dashboardService.expensesByCategory({ month }), [month]),
    changes,
  )
  const items = expenses.data ?? []
  const slices = groupSmallCategories(items)
  const total = items.reduce((sum, item) => sum + item.total, 0)

  let content
  if (expenses.status === 'error') {
    content = <LoadError title="Não foi possível carregar os gastos" onRetry={expenses.retry} />
  } else if (!expenses.data) {
    content = <Skeleton variant="circle" width={CHART_SIZE} height={CHART_SIZE} />
  } else if (items.length === 0) {
    content = (
      <EmptyState
        compact
        icon="budget"
        title="Nenhuma despesa neste mês"
        description="As despesas do mês aparecem aqui, separadas por categoria."
      />
    )
  } else {
    content = (
      <div className="expenses-chart">
        <div className="expenses-chart__donut" aria-hidden="true">
          <ResponsiveContainer
            width={CHART_SIZE}
            height={CHART_SIZE}
            initialDimension={{ width: CHART_SIZE, height: CHART_SIZE }}
          >
            <PieChart>
              <Pie
                data={slices}
                dataKey="total"
                nameKey="name"
                innerRadius="68%"
                outerRadius="100%"
                paddingAngle={slices.length > 1 ? 2 : 0}
                stroke="none"
              >
                {slices.map((slice) => (
                  <Cell key={slice.categoryId} fill={slice.color} />
                ))}
              </Pie>
              <Tooltip content={<SliceTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="expenses-chart__center">
            <span>Total</span>
            <strong>{formatCurrency(total)}</strong>
          </div>
        </div>

        <ul className="expenses-chart__legend" aria-label="Despesas por categoria">
          {slices.map((slice) => (
            <li key={slice.categoryId}>
              <span
                className="expenses-chart__dot"
                style={{ backgroundColor: slice.color }}
                aria-hidden="true"
              />
              <span className="expenses-chart__name">{slice.name}</span>
              <span className="expenses-chart__value">{formatCurrency(slice.total)}</span>
              <span className="expenses-chart__percent">{formatPercent(slice.percent)}</span>
            </li>
          ))}
        </ul>
        <p className="sr-only">Total de despesas do mês: {formatCurrency(total)}</p>
      </div>
    )
  }

  return (
    <Card title="Gastos por categoria" titleAs="h2" className="expenses-card">
      {content}
    </Card>
  )
}
