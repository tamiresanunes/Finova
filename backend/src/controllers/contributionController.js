import * as contributionService from '../services/contributionService.js'
import { validateContribution } from '../validators/goalValidator.js'

/** GET /api/goals/:id/contributions → 200 [aportes] */
export async function list(req, res) {
  res.json(await contributionService.listContributions(req.userId, req.params.id))
}

/** POST /api/goals/:id/contributions → 201 aporte */
export async function create(req, res) {
  const data = validateContribution(req.body)
  res.status(201).json(await contributionService.addContribution(req.userId, req.params.id, data))
}

/** DELETE /api/goals/:id/contributions/:contributionId → 204 */
export async function remove(req, res) {
  await contributionService.deleteContribution(req.userId, req.params.id, req.params.contributionId)
  res.status(204).end()
}
