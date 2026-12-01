import { AppError } from '../lib/errors.js'

const body = (code, message, details = []) => ({ error: { code, message, details } })

/**
 * Último middleware: transforma qualquer erro na resposta padrão.
 * Erros inesperados viram 500 sem expor mensagem nem pilha; o detalhe fica só no log.
 */
// O Express reconhece o tratador de erros pelos 4 parâmetros, então `_next` precisa existir
export function errorHandler(error, _req, res, _next) {
  if (error instanceof AppError) {
    return res.status(error.status).json(body(error.code, error.message, error.details))
  }

  // JSON mal formado no corpo da requisição (erro do express.json)
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json(body('INVALID_JSON', 'O corpo da requisição não é um JSON válido.'))
  }

  console.error(error)
  return res
    .status(500)
    .json(body('INTERNAL_ERROR', 'Não foi possível concluir a operação. Tente novamente.'))
}
