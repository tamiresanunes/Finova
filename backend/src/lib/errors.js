/**
 * Erro esperado da API: vira a resposta { error: { code, message, details } } com o status dado.
 * Qualquer outro erro é tratado como inesperado (500).
 */
export class AppError extends Error {
  /**
   * @param {number} status Status HTTP.
   * @param {string} code Código fixo para o frontend, ex.: "NOT_FOUND", "VALIDATION_ERROR".
   * @param {string} message Mensagem em português para mostrar ao usuário.
   * @param {Array<{ field?: string, message: string }>} [details] Erros por campo.
   */
  constructor(status, code, message, details = []) {
    super(message)
    this.name = 'AppError'
    this.status = status
    this.code = code
    this.details = details
  }
}
