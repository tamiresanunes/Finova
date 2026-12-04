import * as goalService from '../services/goalService.js'
import { validateGoal, validateGoalFilter } from '../validators/goalValidator.js'

/** GET /api/goals?status=active|completed|all → 200 [metas] */
export async function list(req, res) {
  res.json(await goalService.listGoals(req.userId, validateGoalFilter(req.query)))
}

/** POST /api/goals → 201 meta */
export async function create(req, res) {
  const data = validateGoal(req.body, { isNew: true })
  res.status(201).json(await goalService.createGoal(req.userId, data))
}

/** GET /api/goals/:id → 200 meta */
export async function show(req, res) {
  res.json(await goalService.getGoal(req.userId, req.params.id))
}

/** PUT /api/goals/:id → 200 meta */
export async function update(req, res) {
  const data = validateGoal(req.body, { isNew: false })
  res.json(await goalService.updateGoal(req.userId, req.params.id, data))
}

/** DELETE /api/goals/:id → 204 */
export async function remove(req, res) {
  await goalService.deleteGoal(req.userId, req.params.id)
  res.status(204).end()
}
