// Erro único dos serviços, venha da API real ou do banco simulado. As telas usam:
// `status` (ex.: 409), `message` (para mostrar), `fields` (erro de cada campo dos formulários)
// e `code` / `details` (o formato da API: { error: { code, message, details } }).

const CODE_BY_STATUS = {
  400: 'VALIDATION_ERROR',
  401: 'INVALID_TOKEN',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  500: 'INTERNAL_ERROR',
}

export class ApiError extends Error {
  /**
   * @param {number} status Status HTTP (0 quando nem chegou resposta: sem conexão ou tempo esgotado).
   * @param {string} message Mensagem em português, para mostrar ao usuário.
   * @param {Record<string, string>} [fields] Mensagem de erro de cada campo inválido.
   * @param {{ code?: string, details?: { field?: string, message: string }[] }} [extra]
   */
  constructor(status, message, fields, { code, details } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
    this.code = code ?? CODE_BY_STATUS[status] ?? 'ERROR'
    this.details =
      details ??
      Object.entries(fields ?? {}).map(([field, fieldMessage]) => ({
        field,
        message: fieldMessage,
      }))
  }
}

/**
 * Resposta de erro da API → ApiError. Os `details` com campo viram `fields`, no formato que os
 * formulários já usam ({ campo: mensagem }); vale a primeira mensagem de cada campo.
 * @param {number} status
 * @param {unknown} body corpo já lido como JSON (ou null)
 */
export function apiErrorFromResponse(status, body) {
  const error = body && typeof body === 'object' ? body.error : null
  const details = Array.isArray(error?.details) ? error.details : []
  const fields = {}
  for (const detail of details) {
    if (detail?.field && !(detail.field in fields)) fields[detail.field] = detail.message
  }
  return new ApiError(
    status,
    error?.message || 'Não foi possível concluir a operação. Tente novamente.',
    Object.keys(fields).length > 0 ? fields : undefined,
    { code: error?.code, details },
  )
}
