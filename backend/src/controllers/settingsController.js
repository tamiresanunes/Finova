import * as settingsService from '../services/settingsService.js'
import { validateSettingsChanges } from '../validators/settingsValidator.js'

/** GET /api/settings → 200 { spendingAlerts, goalReminders, weeklySummary, animations, ... } */
export async function show(req, res) {
  res.json(await settingsService.getSettings(req.userId))
}

/** PATCH /api/settings → 200 com todas as preferências */
export async function update(req, res) {
  const changes = validateSettingsChanges(req.body)
  res.json(await settingsService.updateSettings(req.userId, changes))
}
