import { AppError } from '../lib/errors.js'

/** Rota que não existe: 404 no formato padrão. */
export function notFound(req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', `Rota não encontrada: ${req.method} ${req.path}`))
}
