import { useCallback, useId, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Card from '../../components/Card/Card.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import Input from '../../components/Input/Input.jsx'
import Select from '../../components/Select/Select.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { dashboardService } from '../../services/index.js'
import { useLoad } from '../../store/useLoad.js'
import { addMonths, formatMonth } from '../../utils/date.js'
import { formatCurrency } from '../../utils/format.js'
import { compactNumber, formatShortMonth } from './chartFormat.js'

const PERIOD_OPTIONS = [
  { value: '3', label: '3 meses' },
  { value: '6', label: '6 meses' },
  { value: '12', label: '12 meses' },
  { value: 'personalizado', label: 'Personalizado' },
]

const CHART_HEIGHT = 260
const MAX_MONTHS = 24
const shiftMonth = (month, delta) => addMonths(`${month}-01`, delta).slice(0, 7)

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const { month, balance, income, expense } = payload[0].payload
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__title">{formatMonth(month)}</p>
      <dl>
        <div>
          <dt>Saldo</dt>
          <dd>{formatCurrency(balance)}</dd>
        </div>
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
 * RF03: saldo acumulado ao fim de cada mês, terminando no mês escolhido no Dashboard
 * (GET /dashboard/evolution, que aceita até 24 meses).
 * @param {{ month: string, changes: number }} props
 */
export default function BalanceChart({ month, changes }) {
  const gradientId = useId()
  const [period, setPeriod] = useState('6')
  const [custom, setCustom] = useState(() => ({ from: shiftMonth(month, -5), to: month }))

  const range =
    period === 'personalizado'
      ? custom
      : { from: shiftMonth(month, -(Number(period) - 1)), to: month }
  let rangeError
  if (period === 'personalizado' && range.from > range.to) {
    rangeError = 'O mês final precisa ser depois do inicial.'
  } else if (period === 'personalizado' && shiftMonth(range.from, MAX_MONTHS - 1) < range.to) {
    rangeError = `Escolha um período de até ${MAX_MONTHS} meses.`
  }

  const { from, to } = range
  const evolution = useLoad(
    useCallback(
      () => (rangeError ? Promise.resolve([]) : dashboardService.evolution({ from, to })),
      [from, to, rangeError],
    ),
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
        title="Sem movimentações neste período"
        description="Cadastre transações ou escolha outro período para ver a evolução do saldo."
      />
    )
  } else {
    const first = data[0]
    const last = data[data.length - 1]
    content = (
      <figure
        className="dashboard-chart"
        aria-label={`Saldo foi de ${formatCurrency(first.balance)} em ${formatMonth(first.month)} para ${formatCurrency(last.balance)} em ${formatMonth(last.month)}`}
      >
        <ResponsiveContainer
          width="100%"
          height={CHART_HEIGHT}
          initialDimension={{ width: 600, height: CHART_HEIGHT }}
        >
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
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
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--color-border-strong)' }} />
            <Area
              type="monotone"
              dataKey="balance"
              name="Saldo"
              stroke="var(--color-primary)"
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              dot={{ r: 3, fill: 'var(--color-primary)', strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </figure>
    )
  }

  return (
    <Card
      title="Evolução do saldo"
      titleAs="h2"
      className="balance-card"
      actions={
        <Select
          label="Período do gráfico"
          hideLabel
          options={PERIOD_OPTIONS}
          value={period}
          onChange={(event) => setPeriod(event.target.value)}
        />
      }
    >
      {period === 'personalizado' && (
        <div className="balance-card__range">
          <Input
            label="De"
            type="month"
            value={custom.from}
            onChange={(event) => setCustom((c) => ({ ...c, from: event.target.value || c.from }))}
          />
          <Input
            label="Até"
            type="month"
            value={custom.to}
            error={rangeError}
            onChange={(event) => setCustom((c) => ({ ...c, to: event.target.value || c.to }))}
          />
        </div>
      )}
      {content}
    </Card>
  )
}
