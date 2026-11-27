import Badge from '../../components/Badge/Badge.jsx'
import Card from '../../components/Card/Card.jsx'
import ProgressBar from '../../components/ProgressBar/ProgressBar.jsx'
import StatCard from '../../components/StatCard/StatCard.jsx'
import { formatMonth } from '../../utils/date.js'
import { BUDGET_STATUS, calcBudgetUsage } from '../../utils/finance/index.js'
import { formatCurrency, formatPercent } from '../../utils/format.js'

const STATUS = {
  [BUDGET_STATUS.WITHIN]: { label: 'Dentro do limite', tone: 'success', bar: 'success' },
  [BUDGET_STATUS.NEAR]: { label: 'Próximo do limite', tone: 'warning', bar: 'warning' },
  [BUDGET_STATUS.OVER]: { label: 'Estourado', tone: 'danger', bar: 'danger' },
}

function CategoryName({ category }) {
  return (
    <span className="budget-usage__name">
      <span
        className="budget-dot"
        style={{ backgroundColor: category?.color }}
        aria-hidden="true"
      />
      {category?.name ?? '—'}
    </span>
  )
}

/**
 * RF24: quanto já foi gasto de cada limite no mês, os totais e as categorias com gasto
 * e sem orçamento (RN24.1 a RN24.3). Muda sozinho quando as transações mudam.
 * @param {{ month: string, budgets: object[], transactions: object[], categories: object[] }} props
 */
export default function BudgetUsage({ month, budgets, transactions, categories }) {
  const categoryById = new Map(categories.map((c) => [c.id, c]))
  const { items, totals, unbudgeted } = calcBudgetUsage(budgets, transactions, categories, month)
  const sorted = [...items].sort((a, b) => b.percent - a.percent)

  return (
    <div className="budget-usage">
      <div className="budget-usage__stats">
        <StatCard label="Orçamento do mês" icon="budget" tone="primary">
          <p className="text-value">{formatCurrency(totals.limit)}</p>
        </StatCard>
        <StatCard label="Gasto" icon="trendingDown" tone="danger">
          <p className="text-value">{formatCurrency(totals.spent)}</p>
          <p className="stat-card__note">{formatPercent(totals.percent)} do orçamento</p>
        </StatCard>
        <StatCard
          label={totals.remaining < 0 ? 'Acima do orçamento' : 'Ainda pode gastar'}
          icon="trendingUp"
          tone={totals.remaining < 0 ? 'danger' : 'success'}
        >
          <p className={`text-value ${totals.remaining < 0 ? 'text-expense' : 'text-income'}`}>
            {formatCurrency(Math.abs(totals.remaining))}
          </p>
        </StatCard>
      </div>

      <Card title={`Gastos de ${formatMonth(month)}`} titleAs="h2">
        <ul className="budget-usage__list">
          {sorted.map((item) => {
            const category = categoryById.get(item.categoryId)
            const status = STATUS[item.status]
            return (
              <li key={item.categoryId} className="budget-usage__item">
                <div className="budget-usage__header">
                  <CategoryName category={category} />
                  <Badge tone={status.tone}>{status.label}</Badge>
                </div>
                <ProgressBar
                  value={item.spent}
                  max={item.limit}
                  label={`Gasto em ${category?.name ?? 'categoria'}`}
                  tone={status.bar}
                />
                <p className="budget-usage__amounts">
                  {formatCurrency(item.spent)} de {formatCurrency(item.limit)}
                  {item.status === BUDGET_STATUS.OVER && (
                    <span className="text-expense">
                      {' '}
                      · {formatCurrency(item.spent - item.limit)} acima
                    </span>
                  )}
                </p>
              </li>
            )
          })}
        </ul>
      </Card>

      {unbudgeted.length > 0 && (
        <Card title="Categorias sem orçamento" titleAs="h2">
          <p className="budget-usage__help">
            Tiveram gastos neste mês, mas não têm limite definido.
          </p>
          <ul className="budget-list">
            {unbudgeted.map((item) => (
              <li key={item.categoryId} className="budget-list__item">
                <CategoryName category={categoryById.get(item.categoryId)} />
                <span className="budget-list__limit">{formatCurrency(item.spent)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
