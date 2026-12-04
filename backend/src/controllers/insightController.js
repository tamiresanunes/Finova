import * as insightService from '../services/insightService.js'
import { validateInsightQuery } from '../validators/insightValidator.js'

/** GET /api/insights?month=AAAA-MM&limit=5 → 200 [{ type, title, message, impact }] */
export async function list(req, res) {
  res.json(await insightService.getInsights(req.userId, validateInsightQuery(req.query)))
}
