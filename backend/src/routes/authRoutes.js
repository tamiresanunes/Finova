import { Router } from 'express'
import { changePassword, login, me, register, updateMe } from '../controllers/authController.js'
import { requireAuth } from '../middlewares/requireAuth.js'

export const authRoutes = Router()

authRoutes.post('/register', register)
authRoutes.post('/login', login)
authRoutes.get('/me', requireAuth, me)
authRoutes.put('/me', requireAuth, updateMe)
authRoutes.put('/password', requireAuth, changePassword)
