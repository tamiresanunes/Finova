import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatCurrency, formatPercent } from '../../utils/format.js'

const BAR_HEIGHT = 32
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

function BarTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const { name, total, percent, count } = payload[0].payload
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__title">{name}</p>
      <p>
        {formatCurrency(total)} · {formatPercent(percent)} · {count}{' '}
        {count === 1 ? 'transação' : 'transações'}
      </p>
    </div>
  )
}

/**
 * Barras horizontais com as despesas de cada categoria, da maior para a menor.
 * @param {{ rows: object[] }} props linhas de `calcCategoryReport().expenses`
 */
export default function CategoryBarChart({ rows }) {
  const height = rows.length * BAR_HEIGHT + 40
  return (
    <figure
      className="report-chart"
      aria-label={`Despesas por categoria: a maior é ${rows[0].name}, com ${formatCurrency(rows[0].total)}`}
    >
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 600, height }}>
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
          <XAxis
            type="number"
            tickFormatter={(value) => compact.format(value)}
            tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={120}
            tick={{ fill: 'var(--color-text)', fontSize: 13 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<BarTooltip />} cursor={{ fill: 'var(--color-bg-secondary)' }} />
          <Bar dataKey="total" name="Despesas" radius={[0, 4, 4, 0]} maxBarSize={20}>
            {rows.map((row) => (
              <Cell key={row.categoryId} fill={row.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </figure>
  )
}
