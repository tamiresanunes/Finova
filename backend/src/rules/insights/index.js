// RN21.1 a RN21.6: os 7 tipos de insight do FE26, cada um numa função própria, com os mesmos
// dados mínimos e limites do frontend (src/utils/finance/insights.js).
import { categoryVariationInsights, positiveInsights } from './categoryChange.js'
import { goalPaceInsights } from './goalPace.js'
import {
  monthProjectionInsights,
  savingsRateInsights,
  topExpenseInsights,
} from './monthInsights.js'
import { recurringInsights } from './recurring.js'
import { MAX_INSIGHTS, buildContext } from './shared.js'

export { INSIGHT_TYPE, MAX_INSIGHTS } from './shared.js'

export const INSIGHT_RULES = [
  categoryVariationInsights, // variacao-categoria
  positiveInsights, // reforco-positivo
  topExpenseInsights, // maior-gasto
  savingsRateInsights, // taxa-poupanca
  monthProjectionInsights, // projecao-mes
  goalPaceInsights, // ritmo-meta
  recurringInsights, // gasto-recorrente
]

/**
 * Insights do mês escolhido, calculados a partir das transações e metas. Só aparecem os tipos
 * que os dados permitem calcular (RN21.2); os de maior impacto primeiro, no máximo 5 (RN21.6).
 * Função pura: não altera os dados recebidos (RN21.3).
 * @param {{ transactions: object[], categories: object[], goals: object[] }} data
 *   datas em "AAAA-MM-DD"; `goals` com `accumulated`; `transactions` com ao menos o mês escolhido
 *   e os 3 anteriores
 * @param {string} month "AAAA-MM"
 * @param {string} today "AAAA-MM-DD"
 * @param {number} [limit=5]
 * @returns {{ type: string, title: string, message: string, impact: number }[]}
 */
export function generateInsights(data, month, today, limit = MAX_INSIGHTS) {
  const context = buildContext(data, month, today)
  return INSIGHT_RULES.flatMap((rule) => rule(context))
    .sort((a, b) => b.impact - a.impact)
    .slice(0, limit)
}
