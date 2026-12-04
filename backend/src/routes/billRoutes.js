import { Router } from 'express'
import { create, list, pay, remove, summary, update } from '../controllers/billController.js'

// Montadas em /api/bills com o requireAuth na frente (routes/index.js)
export const billRoutes = Router()

billRoutes.get('/', list)
billRoutes.get('/summary', summary)
billRoutes.post('/', create)
billRoutes.put('/:id', update)
billRoutes.delete('/:id', remove)
billRoutes.post('/:id/pay', pay)
