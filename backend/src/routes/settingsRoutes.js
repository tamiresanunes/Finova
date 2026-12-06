import { Router } from 'express'
import { show, update } from '../controllers/settingsController.js'

// Montadas em /api/settings com o requireAuth na frente (routes/index.js)
export const settingsRoutes = Router()

settingsRoutes.get('/', show)
settingsRoutes.patch('/', update)
