import { Router } from 'express'
import { dismiss, list } from '../controllers/alertController.js'

// Montadas em /api/alerts com o requireAuth na frente (routes/index.js)
export const alertRoutes = Router()

alertRoutes.get('/', list)
alertRoutes.post('/:key/dismiss', dismiss)
