// RN07.1 a RN07.5: os 8 alertas do FE22, cada um numa função própria, com os mesmos limites e
// níveis do frontend (src/utils/finance/alerts.js).
import { sumMoney } from '../money.js'
import { monthOf } from '../period.js'
import { negativeBalanceAlerts, redMonthAlerts } from './balanceAlerts.js'
import { billDueSoonAlerts, billOverdueAlerts } from './billAlerts.js'
import { budgetNearAlerts, budgetOverAlerts } from './budgetAlerts.js'
import { goalRiskAlerts } from './goalAlerts.js'
import { SEVERITY } from './shared.js'
import { unusualSpendingAlerts } from './unusualSpendingAlerts.js'

export { SEVERITY } from './shared.js'

/** Na ordem da tabela do FE22; dentro de cada nível, essa ordem se mantém. */
export const ALERT_RULES = [
  budgetOverAlerts, // 1. orcamento-estourado
  budgetNearAlerts, // 2. orcamento-perto
  billOverdueAlerts, // 3. conta-vencida
  billDueSoonAlerts, // 4. conta-vencendo
  negativeBalanceAlerts, // 5. saldo-negativo
  redMonthAlerts, // 6. mes-vermelho
  goalRiskAlerts, // 7. meta-risco
  unusualSpendingAlerts, // 8. gasto-fora-padrao
]

/**
 * Alertas ativos para o dia `today`, com os críticos primeiro (RN07.3). Função pura.
 * @param {{
 *   transactions: object[], categories: object[], budgets: object[], bills: object[],
 *   goals: object[], balance?: number,
 * }} data datas em "AAAA-MM-DD"; `budgets` do mês atual; `goals` com `accumulated`.
 *   `transactions` precisa ter ao menos o mês atual e os 3 anteriores; `balance` (saldo de
 *   todas as transações) é calculado a partir delas quando não vem.
 * @param {string} today "AAAA-MM-DD"
 */
export function generateAlerts(data, today) {
  const context = {
    ...data,
    today,
    month: monthOf(today),
    balance:
      data.balance ??
      sumMoney(data.transactions.map((t) => (t.type === 'ENTRADA' ? t.amount : -t.amount))),
  }
  const alerts = ALERT_RULES.flatMap((rule) => rule(context))
  return [
    ...alerts.filter((a) => a.severity === SEVERITY.CRITICAL),
    ...alerts.filter((a) => a.severity === SEVERITY.WARNING),
  ]
}
