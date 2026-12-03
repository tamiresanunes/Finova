import { Router } from 'express'
import {
  evolution,
  expensesByCategory,
  recent,
  summary,
} from '../controllers/dashboardController.js'

// Montadas em /api/dashboard com o requireAuth na frente (routes/index.js)
export const dashboardRoutes = Router()

dashboardRoutes.get('/summary', summary)
dashboardRoutes.get('/evolution', evolution)
dashboardRoutes.get('/expenses-by-category', expensesByCategory)
dashboardRoutes.get('/recent', recent)
