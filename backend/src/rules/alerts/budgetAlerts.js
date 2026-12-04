import { BUDGET_STATUS, budgetStatus } from '../budget.js'
import { formatCurrency, formatPercent } from '../format.js'
import { percentOf, sumMoney } from '../money.js'
import { monthOf } from '../period.js'
import { LINKS, SEVERITY, createAlert } from './shared.js'

/** Gasto e status de cada limite do mês (despesas do mês, sem "Metas/Reserva"). */
function budgetItems({ budgets, transactions, categories, month }) {
  const systemIds = new Set(categories.filter((c) => c.isSystem).map((c) => c.id))
  const spentBy = new Map()
  for (const t of transactions) {
    if (t.type !== 'SAIDA' || monthOf(t.date) !== month || systemIds.has(t.categoryId)) continue
    spentBy.set(t.categoryId, sumMoney([spentBy.get(t.categoryId) ?? 0, t.amount]))
  }
  return budgets
    .filter((budget) => budget.month === month)
    .map(({ categoryId, limit }) => {
      const spent = spentBy.get(categoryId) ?? 0
      return {
        categoryId,
        limit,
        spent,
        percent: percentOf(spent, limit),
        status: budgetStatus(spent, limit),
      }
    })
}

const nameOf = (categories, id) => categories.find((c) => c.id === id)?.name ?? 'Categoria'

/** Regra 1 — Crítico: o gasto de uma categoria passou de 100% do limite do mês. */
export function budgetOverAlerts(data) {
  return budgetItems(data)
    .filter((item) => item.status === BUDGET_STATUS.OVER)
    .map((item) =>
      createAlert({
        rule: 'orcamento-estourado',
        itemId: item.categoryId,
        month: data.month,
        severity: SEVERITY.CRITICAL,
        title: `Orçamento de ${nameOf(data.categories, item.categoryId)} estourado`,
        message: `Você gastou ${formatCurrency(item.spent)} de ${formatCurrency(item.limit)} (${formatPercent(item.percent)}).`,
        link: LINKS.budget,
      }),
    )
}

/** Regra 2 — Atenção: o gasto de uma categoria está entre 80% e 100% do limite do mês. */
export function budgetNearAlerts(data) {
  return budgetItems(data)
    .filter((item) => item.status === BUDGET_STATUS.NEAR)
    .map((item) =>
      createAlert({
        rule: 'orcamento-perto',
        itemId: item.categoryId,
        month: data.month,
        severity: SEVERITY.WARNING,
        title: `Orçamento de ${nameOf(data.categories, item.categoryId)} perto do limite`,
        message: `Já foram ${formatPercent(item.percent)} do limite de ${formatCurrency(item.limit)}.`,
        link: LINKS.budget,
      }),
    )
}
