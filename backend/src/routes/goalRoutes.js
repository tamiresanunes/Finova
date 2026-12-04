import { Router } from 'express'
import * as contributions from '../controllers/contributionController.js'
import { create, list, remove, show, update } from '../controllers/goalController.js'

// Montadas em /api/goals com o requireAuth na frente (routes/index.js)
export const goalRoutes = Router()

goalRoutes.get('/', list)
goalRoutes.post('/', create)
goalRoutes.get('/:id', show)
goalRoutes.put('/:id', update)
goalRoutes.delete('/:id', remove)

// Aportes e resgates de cada meta (RF28)
goalRoutes.get('/:id/contributions', contributions.list)
goalRoutes.post('/:id/contributions', contributions.create)
goalRoutes.delete('/:id/contributions/:contributionId', contributions.remove)
