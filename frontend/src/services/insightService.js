import { mockRequest } from './request.js'

/**
 * @typedef {{ type: string, title: string, message: string, impact: number }} Insight
 *   `impact` em reais, usado para ordenar (RN21.6)
 */

export const insightService = {
  /**
   * GET /insights?month=&limit= — RF21, os mais relevantes primeiro (máximo 5).
   * Os 7 tipos (RN21.4) entram na FE26; até lá a lista vem vazia.
   * @param {{ month?: string, limit?: number }} [_params]
   * @returns {Promise<Insight[]>}
   */
  list(_params) {
    return mockRequest(() => [])
  },
}
