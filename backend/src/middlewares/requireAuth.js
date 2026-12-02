import { AppError } from '../lib/errors.js'
import { verifyToken } from '../lib/token.js'

/**
 * Exige `Authorization: Bearer <token>` válido e coloca o id do usuário em `req.userId`.
 * Sem token ou inválido → 401 INVALID_TOKEN; expirado → 401 TOKEN_EXPIRED.
 */
export function requireAuth(req, _res, next) {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'INVALID_TOKEN', 'Entre na sua conta para continuar.'))
  }
  req.userId = verifyToken(token)
  next()
}
