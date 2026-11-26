import { sumMoney } from '../../utils/finance/money.js'

export const MAX_SLICES = 6
export const OTHERS_ID = 'outras'

/**
 * Com mais de 6 categorias, mantém as 5 maiores e junta as menores em "Outras"
 * (o gráfico fica sempre com no máximo 6 fatias).
 * @param {{ categoryId: string, name: string, color: string, total: number, percent: number }[]} items
 *   já ordenados do maior para o menor (como devolve `calcExpensesByCategory`)
 */
export function groupSmallCategories(items, maxSlices = MAX_SLICES) {
  if (items.length <= maxSlices) return items
  const kept = items.slice(0, maxSlices - 1)
  const rest = items.slice(maxSlices - 1)
  return [
    ...kept,
    {
      categoryId: OTHERS_ID,
      name: 'Outras',
      color: 'var(--color-border-strong)',
      total: sumMoney(rest.map((item) => item.total)),
      percent: rest.reduce((sum, item) => sum + item.percent, 0),
    },
  ]
}
