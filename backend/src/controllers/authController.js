import * as authService from '../services/authService.js'
import { validateLogin, validateRegister } from '../validators/authValidator.js'

/** POST /api/auth/register → 201 { user, token } */
export async function register(req, res) {
  res.status(201).json(await authService.register(validateRegister(req.body)))
}

/** POST /api/auth/login → 200 { user, token } */
export async function login(req, res) {
  res.json(await authService.login(validateLogin(req.body)))
}

/** GET /api/auth/me → dados do usuário logado */
export async function me(req, res) {
  res.json({ user: await authService.getCurrentUser(req.userId) })
}
