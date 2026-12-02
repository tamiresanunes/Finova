import jwt from 'jsonwebtoken'
import { env } from './env.js'
import { AppError } from './errors.js'

function secret() {
  // Sem segredo não dá para assinar nem conferir tokens: falha alto, em vez de aceitar qualquer um
  if (!env.jwtSecret) throw new Error('JWT_SECRET não foi definido no ambiente.')
  return env.jwtSecret
}

/** RN30.1: token de login com o id do usuário em `sub`, válido por JWT_EXPIRES_IN. */
export const signToken = (userId) =>
  jwt.sign({}, secret(), { subject: userId, expiresIn: env.jwtExpiresIn })

/**
 * Confere o token e devolve o id do usuário.
 * Expirado → 401 TOKEN_EXPIRED (o frontend manda para o login); qualquer outro problema → 401 INVALID_TOKEN.
 */
export function verifyToken(token) {
  try {
    const { sub } = jwt.verify(token, secret(), { algorithms: ['HS256'] })
    if (!sub) throw new Error('Token sem usuário.')
    return sub
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError(401, 'TOKEN_EXPIRED', 'Sua sessão expirou. Entre novamente.')
    }
    throw new AppError(401, 'INVALID_TOKEN', 'Sessão inválida. Entre novamente.')
  }
}
