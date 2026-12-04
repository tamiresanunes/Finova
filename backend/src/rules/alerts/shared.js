// Partes comuns das regras de alertas (FE22): níveis, limites, links e o formato de cada alerta.

export const SEVERITY = { CRITICAL: 'CRITICO', WARNING: 'ATENCAO' }

export const BILL_DUE_SOON_DAYS = 3
export const GOAL_RISK_DAYS = 30
export const UNUSUAL_FACTOR = 2
export const AVERAGE_MONTHS = 3

/** Telas do frontend para onde cada alerta leva. */
export const LINKS = {
  budget: '/orcamento',
  bills: '/contas',
  goals: '/metas',
  transactions: '/transacoes',
}

export const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`

/**
 * Um alerta. A `key` = regra + item + mês, para o alerta dispensado não voltar no mesmo mês
 * (RN07.5) e voltar no mês seguinte se a condição continuar.
 * @returns {{ key: string, rule: string, severity: string, title: string, message: string, link: string }}
 */
export const createAlert = ({ rule, itemId, month, severity, title, message, link }) => ({
  key: `${rule}:${itemId}:${month}`,
  rule,
  severity,
  title,
  message,
  link,
})
