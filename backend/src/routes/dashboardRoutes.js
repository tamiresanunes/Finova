import { Router } from 'express'
import { summary } from '../controllers/dashboardController.js'

// Montadas em /api/dashboard com o requireAuth na frente (routes/index.js)
export const dashboardRoutes = Router()

dashboardRoutes.get('/summary', summary)
