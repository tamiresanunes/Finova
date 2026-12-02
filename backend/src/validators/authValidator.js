import { AppError } from '../lib/errors.js'

export const MIN_PASSWORD_LENGTH = 8
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const text = (value) => (typeof value === 'string' ? value.trim() : '')

/** RN29.2 e item do BE03: e-mail guardado em minúsculas e sem espaços. */
export const normalizeEmail = (email) => text(email).toLowerCase()

function assertNoErrors(details) {
  if (details.length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os campos destacados.', details)
  }
}

/**
 * RN29.1 a RN29.3: nome, e-mail válido e senha com pelo menos 8 caracteres.
 * @returns {{ name: string, email: string, password: string }} dados prontos para gravar
 */
export function validateRegister(body = {}) {
  const name = text(body.name)
  const email = normalizeEmail(body.email)
  const password = typeof body.password === 'string' ? body.password : ''
  const details = []
  if (!name) details.push({ field: 'name', message: 'Informe seu nome.' })
  if (!EMAIL_PATTERN.test(email))
    details.push({ field: 'email', message: 'Informe um e-mail válido.' })
  if (password.length < MIN_PASSWORD_LENGTH) {
    details.push({
      field: 'password',
      message: `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    })
  }
  assertNoErrors(details)
  return { name, email, password }
}

/** Login: e-mail e senha preenchidos. Se estiverem errados, o serviço responde 401. */
export function validateLogin(body = {}) {
  const email = normalizeEmail(body.email)
  const password = typeof body.password === 'string' ? body.password : ''
  const details = []
  if (!email) details.push({ field: 'email', message: 'Informe seu e-mail.' })
  if (!password) details.push({ field: 'password', message: 'Informe sua senha.' })
  assertNoErrors(details)
  return { email, password }
}
