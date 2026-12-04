import { Router } from 'express'
import { copyPrevious, save, show } from '../controllers/budgetController.js'

// Montadas em /api/budgets com o requireAuth na frente (routes/index.js)
export const budgetRoutes = Router()

budgetRoutes.get('/', show)
budgetRoutes.put('/:month', save)
budgetRoutes.post('/:month/copy-previous', copyPrevious)
