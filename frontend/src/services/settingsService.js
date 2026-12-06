import { api } from './http.js'
import { ApiError, mockRequest, selectService } from './request.js'

/**
 * @typedef {{
 *   spendingAlerts: boolean, goalReminders: boolean, weeklySummary: boolean,
 *   animations: boolean, hideBalances: boolean, autoBackup: boolean,
 * }} Settings
 */

/** Preferências de quem ainda não mudou nada. */
export const DEFAULT_SETTINGS = Object.freeze({
  spendingAlerts: true,
  goalReminders: true,
  weeklySummary: false,
  animations: true,
  hideBalances: false,
  autoBackup: true,
})

/** Preferências salvas, completadas com o padrão (bancos antigos não têm `settings`). */
export const settingsOf = (data) => ({ ...DEFAULT_SETTINGS, ...data.settings })

const mockSettingsService = {
  /**
   * GET /settings
   * @returns {Promise<Settings>}
   */
  get() {
    return mockRequest(({ data }) => settingsOf(data))
  },

  /**
   * PATCH /settings — muda só as preferências enviadas.
   * @param {Partial<Settings>} changes
   * @returns {Promise<Settings>} 400 se vier uma chave desconhecida ou um valor que não é true/false
   */
  update(changes) {
    return mockRequest(({ data }) => {
      for (const [key, value] of Object.entries(changes)) {
        if (!(key in DEFAULT_SETTINGS) || typeof value !== 'boolean') {
          throw new ApiError(400, 'Preferência inválida.')
        }
      }
      data.settings = { ...settingsOf(data), ...changes }
      return data.settings
    })
  },
}

// API real (BE18): as mesmas rotas, com as preferências guardadas no usuário
const apiSettingsService = {
  get: () => api.get('/settings'),
  update: (changes) => api.patch('/settings', changes),
}

export const settingsService = selectService(mockSettingsService, apiSettingsService)
