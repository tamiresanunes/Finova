import { Router } from 'express'
import { health } from '../controllers/healthController.js'
import { requireAuth } from '../middlewares/requireAuth.js'
import { authRoutes } from './authRoutes.js'
import { alertRoutes } from './alertRoutes.js'
import { billRoutes } from './billRoutes.js'
import { budgetRoutes } from './budgetRoutes.js'
import { categoryRoutes } from './categoryRoutes.js'
import { dashboardRoutes } from './dashboardRoutes.js'
import { goalRoutes } from './goalRoutes.js'
import { insightRoutes } from './insightRoutes.js'
import { reportRoutes } from './reportRoutes.js'
import { settingsRoutes } from './settingsRoutes.js'
import { transactionRoutes } from './transactionRoutes.js'

/**
 * Todas as rotas da API, montadas em /api pelo app.js.
 *
 * Públicas: só `GET /health`, `POST /auth/register` e `POST /auth/login`.
 * Todas as outras exigem login: monte cada área com o `requireAuth` na frente, assim:
 *   routes.use('/categories', requireAuth, categoryRoutes)
 * O middleware fica no caminho de cada área (e não em toda a API) para que um endereço
 * que não existe continue respondendo 404, e não 401.
 */
export const routes = Router()

routes.get('/health', health)
routes.use('/auth', authRoutes) // register e login são públicas; /auth/me usa o requireAuth
routes.use('/categories', requireAuth, categoryRoutes)
routes.use('/transactions', requireAuth, transactionRoutes)
routes.use('/dashboard', requireAuth, dashboardRoutes)
routes.use('/goals', requireAuth, goalRoutes)
routes.use('/budgets', requireAuth, budgetRoutes)
routes.use('/bills', requireAuth, billRoutes)
routes.use('/alerts', requireAuth, alertRoutes)
routes.use('/reports', requireAuth, reportRoutes)
routes.use('/insights', requireAuth, insightRoutes)
routes.use('/settings', requireAuth, settingsRoutes)
