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

const MAX_TEXT = 120
const passwordOf = (value) => (typeof value === 'string' ? value : '')

/**
 * PUT /auth/me: nome e e-mail obrigatórios; telefone opcional com DDD (10 ou 11 dígitos);
 * cidade opcional. Telefone e cidade vazios ficam `null`.
 * @returns {{ name: string, email: string, phone: string | null, city: string | null }}
 */
export function validateProfile(body = {}) {
  const name = text(body.name)
  const email = normalizeEmail(body.email)
  const phone = text(body.phone)
  const city = text(body.city)
  const details = []
  if (!name) details.push({ field: 'name', message: 'Informe seu nome.' })
  else if (name.length > MAX_TEXT)
    details.push({ field: 'name', message: 'Use até 120 caracteres.' })
  if (!EMAIL_PATTERN.test(email))
    details.push({ field: 'email', message: 'Informe um e-mail válido.' })
  if (phone && ![10, 11].includes(phone.replace(/\D/g, '').length)) {
    details.push({ field: 'phone', message: 'Informe o telefone com DDD, como (11) 99999-0000.' })
  }
  if (city.length > MAX_TEXT) details.push({ field: 'city', message: 'Use até 120 caracteres.' })
  assertNoErrors(details)
  return { name, email, phone: phone || null, city: city || null }
}

/**
 * PUT /auth/password: a senha atual preenchida e a nova com pelo menos 8 caracteres (RN29.3).
 * @returns {{ currentPassword: string, newPassword: string }}
 */
export function validatePasswordChange(body = {}) {
  const currentPassword = passwordOf(body.currentPassword)
  const newPassword = passwordOf(body.newPassword)
  const details = []
  if (!currentPassword)
    details.push({ field: 'currentPassword', message: 'Informe sua senha atual.' })
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    details.push({
      field: 'newPassword',
      message: `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    })
  }
  assertNoErrors(details)
  return { currentPassword, newPassword }
}
