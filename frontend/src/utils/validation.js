const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isValidEmail = (email) => EMAIL_PATTERN.test(email.trim())

export const MIN_PASSWORD_LENGTH = 8

/**
 * Coloca o foco no primeiro campo com erro, na ordem do formulário.
 * @param {HTMLFormElement} form
 * @param {Record<string, string | undefined>} errors chave = atributo `name` do campo
 */
export function focusFirstError(form, errors) {
  const first = [...form.elements].find((element) => errors[element.name])
  first?.focus()
}
