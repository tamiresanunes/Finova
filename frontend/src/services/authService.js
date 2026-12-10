import { emptyUserData } from '../mocks/seed.js'
import { newId } from '../mocks/db.js'
import { MIN_PASSWORD_LENGTH, isValidEmail } from '../utils/validation.js'
import { api } from './http.js'
import { ApiError, assertValid, mockRequest, mockToken, selectService } from './request.js'

/**
 * @typedef {{
 *   id: string, name: string, email: string, phone: string, city: string, createdAt: string | null,
 * }} User
 * @typedef {{ user: User, token: string }} Session
 */

const publicUser = ({ id, name, email, phone = '', city = '', createdAt = null }) => ({
  id,
  name,
  email,
  phone,
  city,
  createdAt,
})

const phoneDigits = (phone) => phone.replace(/\D/g, '')
const sessionOf = (user) => ({ user: publicUser(user), token: mockToken(user.id) })

const mockAuthService = {
  /**
   * POST /auth/register — RN29.1 a RN29.3.
   * @param {{ name: string, email: string, password: string }} input
   * @returns {Promise<Session>} 400 com campos inválidos; 409 se o e-mail já existe
   */
  register(input) {
    return mockRequest(
      ({ db }) => {
        const name = input.name?.trim() ?? ''
        const email = input.email?.trim().toLowerCase() ?? ''
        const password = input.password ?? ''
        const fields = {}
        if (!name) fields.name = 'Informe seu nome.'
        if (!isValidEmail(email)) fields.email = 'Informe um e-mail válido.'
        if (password.length < MIN_PASSWORD_LENGTH) {
          fields.password = `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`
        }
        assertValid(fields)

        if (db.users.some((user) => user.email === email)) {
          throw new ApiError(409, 'Este e-mail já está cadastrado.', {
            email: 'Este e-mail já está cadastrado.',
          })
        }

        // No mock a senha fica em texto puro; no backend ela é guardada com bcrypt
        const user = { id: newId(), name, email, password, createdAt: new Date().toISOString() }
        db.users.push(user)
        db.userData[user.id] = emptyUserData()
        return sessionOf(user)
      },
      { auth: false },
    )
  },

  /**
   * POST /auth/login — RN30.1.
   * @param {{ email: string, password: string }} input
   * @returns {Promise<Session>} 401 com mensagem genérica se os dados estiverem errados
   */
  login({ email, password }) {
    return mockRequest(
      ({ db }) => {
        const user = db.users.find((candidate) => candidate.email === email?.trim().toLowerCase())
        if (!user || user.password !== password) {
          throw new ApiError(401, 'E-mail ou senha incorretos.')
        }
        return sessionOf(user)
      },
      { auth: false },
    )
  },

  /**
   * POST /auth/forgot-password — pede o link para criar uma nova senha.
   * Responde igual exista ou não a conta, para não revelar quais e-mails estão cadastrados.
   * No mock nenhum e-mail é enviado.
   * @param {{ email: string }} input
   * @returns {Promise<void>} 400 se o e-mail for inválido
   */
  requestPasswordReset({ email }) {
    return mockRequest(
      () => {
        if (!isValidEmail(email ?? '')) assertValid({ email: 'Informe um e-mail válido.' })
      },
      { auth: false },
    )
  },

  /**
   * GET /auth/me — usuário da sessão atual.
   * @returns {Promise<User>}
   */
  me() {
    return mockRequest(({ user }) => publicUser(user))
  },

  /**
   * PUT /auth/me — dados do perfil. Telefone e cidade são opcionais.
   * @param {{ name: string, email: string, phone?: string, city?: string }} input
   * @returns {Promise<User>} 400 com campos inválidos; 409 se o e-mail é de outra conta
   */
  updateProfile(input) {
    return mockRequest(({ db, user }) => {
      const name = input.name?.trim() ?? ''
      const email = input.email?.trim().toLowerCase() ?? ''
      const phone = input.phone?.trim() ?? ''
      const city = input.city?.trim() ?? ''
      const fields = {}
      if (!name) fields.name = 'Informe seu nome.'
      if (!isValidEmail(email)) fields.email = 'Informe um e-mail válido.'
      if (phone && ![10, 11].includes(phoneDigits(phone).length)) {
        fields.phone = 'Informe o telefone com DDD, como (11) 99999-0000.'
      }
      assertValid(fields)

      if (db.users.some((other) => other.id !== user.id && other.email === email)) {
        throw new ApiError(409, 'Este e-mail já está cadastrado.', {
          email: 'Este e-mail já está cadastrado.',
        })
      }
      Object.assign(user, { name, email, phone, city })
      return publicUser(user)
    })
  },

  /**
   * PUT /auth/password — troca a senha conferindo a atual.
   * @param {{ currentPassword: string, newPassword: string }} input
   * @returns {Promise<void>} 400 com a senha atual errada ou a nova curta demais
   */
  changePassword({ currentPassword, newPassword }) {
    return mockRequest(({ user }) => {
      const fields = {}
      if (!currentPassword) fields.currentPassword = 'Informe sua senha atual.'
      else if (currentPassword !== user.password) fields.currentPassword = 'Senha atual incorreta.'
      if ((newPassword ?? '').length < MIN_PASSWORD_LENGTH) {
        fields.newPassword = `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`
      }
      assertValid(fields)
      user.password = newPassword
    })
  },
}

// API real (INT02 e BE19). Recuperar senha ainda não tem rota no backend: continua no
// simulado, que responde 503 com a API ligada.
const apiAuthService = {
  register: (input) => api.post('/auth/register', input, { auth: false }),
  login: (input) => api.post('/auth/login', input, { auth: false }),
  me: async () => (await api.get('/auth/me')).user,
  updateProfile: async (input) => (await api.put('/auth/me', input)).user,
  changePassword: (input) => api.put('/auth/password', input),
}

export const authService = selectService(mockAuthService, apiAuthService)
