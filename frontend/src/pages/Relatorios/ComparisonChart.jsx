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
import { formatMonth } from '../../utils/date.js'
import { formatCurrency } from '../../utils/format.js'

const HEIGHT = 280
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const shortMonth = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
const formatShortMonth = (month) => {
  const [year, monthNumber] = month.split('-').map(Number)
  return `${shortMonth.format(new Date(year, monthNumber - 1, 1)).replace('.', '')}/${String(year).slice(2)}`
}

function ComparisonTooltip({ active, payload }) {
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
 * Barras agrupadas com receitas e despesas de cada mês da comparação.
 * @param {{ rows: { month: string, income: number, expense: number }[] }} props
 */
export default function ComparisonChart({ rows }) {
  return (
    <figure
      className="report-chart"
      aria-label={`Receitas e despesas de ${rows.map((row) => formatMonth(row.month)).join(', ')}`}
    >
      <ResponsiveContainer
        width="100%"
        height={HEIGHT}
        initialDimension={{ width: 600, height: HEIGHT }}
      >
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={4}>
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="month"
            tickFormatter={formatShortMonth}
            tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(value) => compact.format(value)}
            tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip content={<ComparisonTooltip />} cursor={{ fill: 'var(--color-bg-secondary)' }} />
          <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: 13 }} />
          <Bar
            dataKey="income"
            name="Receitas"
            fill="var(--color-success)"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
          <Bar
            dataKey="expense"
            name="Despesas"
            fill="var(--color-danger)"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </figure>
  )
}
