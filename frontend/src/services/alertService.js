import { mockRequest } from './request.js'

/**
 * @typedef {{
 *   key: string, rule: string, severity: 'CRITICO' | 'ATENCAO',
 *   title: string, message: string, link: string
 * }} Alert  `key` = regra + item + mês (RN07.5)
 */

export const alertService = {
  /**
   * GET /alerts — alertas ativos, críticos primeiro, sem os dispensados (RF07).
   * As 8 regras (RN07.4) entram na FE22; até lá a lista vem vazia.
   * @returns {Promise<Alert[]>}
   */
  list() {
    return mockRequest(() => [])
  },

  /**
   * POST /alerts/:key/dismiss — o alerta não volta enquanto a chave for a mesma.
   * @param {string} key
   * @returns {Promise<void>}
   */
  dismiss(key) {
    return mockRequest(({ data }) => {
      if (!data.dismissedAlerts.includes(key)) data.dismissedAlerts.push(key)
    })
  },
}
