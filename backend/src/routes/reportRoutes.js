import { Router } from 'express'
import { categories, compare } from '../controllers/reportController.js'

// Montadas em /api/reports com o requireAuth na frente (routes/index.js)
export const reportRoutes = Router()

reportRoutes.get('/categories', categories)
reportRoutes.get('/compare', compare)
