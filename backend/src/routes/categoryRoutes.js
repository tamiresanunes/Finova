import { Router } from 'express'
import { create, list, remove, update } from '../controllers/categoryController.js'

// Montadas em /api/categories com o requireAuth na frente (routes/index.js)
export const categoryRoutes = Router()

categoryRoutes.get('/', list)
categoryRoutes.post('/', create)
categoryRoutes.put('/:id', update)
categoryRoutes.delete('/:id', remove)
