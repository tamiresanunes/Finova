import { Router } from 'express'
import { create, list, remove, show, update } from '../controllers/goalController.js'

// Montadas em /api/goals com o requireAuth na frente (routes/index.js).
// Aportes e resgates (/goals/:id/contributions) entram na BE12.
export const goalRoutes = Router()

goalRoutes.get('/', list)
goalRoutes.post('/', create)
goalRoutes.get('/:id', show)
goalRoutes.put('/:id', update)
goalRoutes.delete('/:id', remove)
