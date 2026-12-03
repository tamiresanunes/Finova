import { Router } from 'express'
import { create, remove, show, update } from '../controllers/transactionController.js'

// Montadas em /api/transactions com o requireAuth na frente (routes/index.js).
// A listagem com filtros (GET /) entra na BE07.
export const transactionRoutes = Router()

transactionRoutes.post('/', create)
transactionRoutes.get('/:id', show)
transactionRoutes.put('/:id', update)
transactionRoutes.delete('/:id', remove)
