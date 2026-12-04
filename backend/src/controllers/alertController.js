import * as alertService from '../services/alertService.js'
import { validateAlertKey } from '../validators/alertValidator.js'

/** GET /api/alerts → 200 [{ key, rule, severity, title, message, link }] */
export async function list(req, res) {
  res.json(await alertService.listAlerts(req.userId))
}

/** POST /api/alerts/:key/dismiss → 204 */
export async function dismiss(req, res) {
  await alertService.dismissAlert(req.userId, validateAlertKey(req.params.key))
  res.status(204).end()
}
