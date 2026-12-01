import { Router } from 'express'
import { health } from '../controllers/healthController.js'

// Todas as rotas da API, montadas em /api pelo app.js
export const routes = Router()

routes.get('/health', health)
