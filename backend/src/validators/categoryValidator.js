import { AppError } from '../lib/errors.js'

export const TRANSACTION_TYPES = ['ENTRADA', 'SAIDA']
const HEX_COLOR = /^#[0-9a-f]{6}$/i

const validationError = (details) =>
  new AppError(400, 'VALIDATION_ERROR', 'Verifique os campos destacados.', details)

/** Filtro `?type=` da listagem: vazio (todas) ou ENTRADA/SAIDA. */
export function validateCategoryFilter(query = {}) {
  const { type } = query
  if (type === undefined || type === '') return {}
  if (!TRANSACTION_TYPES.includes(type)) {
    throw validationError([{ field: 'type', message: 'Use ENTRADA ou SAIDA.' }])
  }
  return { type }
}

/**
 * Nome e cor (e o tipo, ao criar). Ao editar, o tipo não muda: o que vier no corpo é ignorado.
 * @param {object} body
 * @param {{ isNew: boolean }} options
 */
export function validateCategory(body = {}, { isNew }) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const color = typeof body.color === 'string' ? body.color.trim().toLowerCase() : ''
  const details = []
  if (!name) details.push({ field: 'name', message: 'Informe o nome.' })
  else if (name.length > 40)
    details.push({ field: 'name', message: 'Use no máximo 40 caracteres.' })
  if (isNew && !TRANSACTION_TYPES.includes(body.type)) {
    details.push({ field: 'type', message: 'Escolha Entrada ou Saída.' })
  }
  if (!HEX_COLOR.test(color)) {
    details.push({ field: 'color', message: 'Escolha uma cor (formato #RRGGBB).' })
  }
  if (details.length > 0) throw validationError(details)
  return isNew ? { name, type: body.type, color } : { name, color }
}
