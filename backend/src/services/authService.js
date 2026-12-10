import bcrypt from 'bcryptjs'
import { AppError } from '../lib/errors.js'
import { prisma } from '../lib/prisma.js'
import { signToken } from '../lib/token.js'

// RN29.3: custo 10 do bcrypt
const BCRYPT_COST = 10

// Hash de uma senha qualquer, comparado quando o e-mail não existe: o login demora o mesmo
// tempo nos dois casos e não revela quais e-mails estão cadastrados
const DUMMY_HASH = bcrypt.hashSync('finova-senha-que-nao-existe', BCRYPT_COST)

const emailInUse = () =>
  new AppError(409, 'EMAIL_IN_USE', 'Este e-mail já está cadastrado.', [
    { field: 'email', message: 'Este e-mail já está cadastrado.' },
  ])

/** Dados do usuário que podem sair da API; o passwordHash nunca sai. */
export const publicUser = ({ id, name, email, phone, city, createdAt }) => ({
  id,
  name,
  email,
  phone: phone ?? '',
  city: city ?? '',
  createdAt,
})

const sessionOf = (user) => ({ user: publicUser(user), token: signToken(user.id) })

/** RF29: cria a conta e já devolve a sessão. */
export async function register({ name, email, password }) {
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) throw emailInUse()

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST)
  try {
    const user = await prisma.user.create({ data: { name, email, passwordHash } })
    return sessionOf(user)
  } catch (error) {
    // Dois cadastros com o mesmo e-mail ao mesmo tempo: o índice único do banco barra o segundo
    if (error.code === 'P2002') throw emailInUse()
    throw error
  }
}

/** RF30 / RN30.1: e-mail e senha corretos geram o token; errados → 401 com mensagem genérica. */
export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } })
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha incorretos.')
  }
  return sessionOf(user)
}

/** Usuário do token. Se a conta não existe mais, a sessão deixa de valer. */
export async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new AppError(401, 'INVALID_TOKEN', 'Sessão inválida. Entre novamente.')
  return publicUser(user)
}

/** PUT /auth/me: dados do perfil; e-mail de outra conta → 409. */
export async function updateProfile(userId, data) {
  const other = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } })
  if (other && other.id !== userId) throw emailInUse()
  try {
    return publicUser(await prisma.user.update({ where: { id: userId }, data }))
  } catch (error) {
    if (error.code === 'P2002') throw emailInUse()
    throw error
  }
}

/** PUT /auth/password: troca a senha conferindo a atual; errada → 400 no campo da senha atual. */
export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os campos destacados.', [
      { field: 'currentPassword', message: 'Senha atual incorreta.' },
    ])
  }
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST)
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } })
}
