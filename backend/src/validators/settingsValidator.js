import { AppError } from '../lib/errors.js'

/** Preferências de quem ainda não mudou nada (as mesmas do frontend). */
export const DEFAULT_SETTINGS = Object.freeze({
  spendingAlerts: true,
  goalReminders: true,
  weeklySummary: false,
  animations: true,
  hideBalances: false,
  autoBackup: true,
})

/**
 * Corpo do PATCH /settings: só chaves conhecidas, cada uma true ou false, e pelo menos uma.
 * @returns {Partial<typeof DEFAULT_SETTINGS>}
 */
export function validateSettingsChanges(body) {
  const entries =
    body && typeof body === 'object' && !Array.isArray(body) ? Object.entries(body) : []
  const details = entries
    .filter(([key, value]) => !(key in DEFAULT_SETTINGS) || typeof value !== 'boolean')
    .map(([key]) => ({
      field: key,
      message: key in DEFAULT_SETTINGS ? 'Use true ou false.' : 'Preferência desconhecida.',
    }))
  if (entries.length === 0)
    details.push({ field: 'settings', message: 'Envie ao menos uma preferência.' })
  if (details.length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Preferência inválida.', details)
  }
  return Object.fromEntries(entries)
}
