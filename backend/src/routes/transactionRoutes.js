import { Router } from 'express'
import { create, list, remove, show, update } from '../controllers/transactionController.js'

// Montadas em /api/transactions com o requireAuth na frente (routes/index.js)
export const transactionRoutes = Router()

transactionRoutes.get('/', list)
transactionRoutes.post('/', create)
transactionRoutes.get('/:id', show)
transactionRoutes.put('/:id', update)
transactionRoutes.delete('/:id', remove)
