import { Router } from 'express'
import { list } from '../controllers/insightController.js'

// Montada em /api/insights com o requireAuth na frente (routes/index.js). Só leitura (RN21.3).
export const insightRoutes = Router()

insightRoutes.get('/', list)
