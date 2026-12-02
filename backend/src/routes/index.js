import { Router } from 'express'
import { health } from '../controllers/healthController.js'
import { authRoutes } from './authRoutes.js'

// Todas as rotas da API, montadas em /api pelo app.js
export const routes = Router()

routes.get('/health', health)
routes.use('/auth', authRoutes)
