import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Banco simulado em memória só com o que a autenticação usa.
// Os testes com o PostgreSQL de verdade entram na BE08.
const users = []
vi.mock('./lib/prisma.js', () => {
  const matches = (where) => (user) =>
    Object.entries(where).every(([key, value]) => user[key] === value)
  return {
    prisma: {
      user: {
        findUnique: async ({ where }) => users.find(matches(where)) ?? null,
        create: async ({ data }) => {
          const user = {
            id: `user-${users.length + 1}`,
            phone: null,
            city: null,
            createdAt: new Date(),
            ...data,
          }
          users.push(user)
          return user
        },
        update: async ({ where, data }) => Object.assign(users.find(matches(where)), data),
      },
    },
  }
})

const { default: app } = await import('./app.js')

const SECRET = 'segredo-so-para-os-testes'
const valid = { name: 'Ana Souza', email: 'ana@finova.app', password: 'senha1234' }
const register = (body) => request(app).post('/api/auth/register').send(body)
const login = (body) => request(app).post('/api/auth/login').send(body)
const me = (token) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)

beforeEach(() => {
  users.length = 0
})

describe('POST /api/auth/register', () => {
  it('cria a conta e devolve 201 com o usuário e o token', async () => {
    const response = await register(valid)

    expect(response.status).toBe(201)
    expect(response.body.user).toMatchObject({ name: 'Ana Souza', email: 'ana@finova.app' })
    expect(jwt.verify(response.body.token, SECRET).sub).toBe(response.body.user.id)
  })

  it('guarda o e-mail em minúsculas e sem espaços, e a senha com bcrypt custo 10', async () => {
    const response = await register({ ...valid, name: '  Ana  ', email: '  ANA@Finova.App ' })

    expect(response.body.user).toMatchObject({ name: 'Ana', email: 'ana@finova.app' })
    const [saved] = users
    expect(saved.passwordHash).not.toBe(valid.password)
    expect(bcrypt.getRounds(saved.passwordHash)).toBe(10)
    expect(await bcrypt.compare(valid.password, saved.passwordHash)).toBe(true)
  })

  it('nunca devolve a senha nem o hash', async () => {
    const response = await register(valid)
    expect(JSON.stringify(response.body)).not.toMatch(/password|senha1234/i)
  })

  it('e-mail já usado → 409', async () => {
    await register(valid)
    const response = await register({ ...valid, email: 'ANA@finova.app' })

    expect(response.status).toBe(409)
    expect(response.body.error).toMatchObject({
      code: 'EMAIL_IN_USE',
      details: [{ field: 'email', message: 'Este e-mail já está cadastrado.' }],
    })
  })

  it('dados inválidos → 400 com o erro de cada campo', async () => {
    const response = await register({ name: ' ', email: 'sem-arroba', password: '123' })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
    expect(response.body.error.details).toEqual([
      { field: 'name', message: 'Informe seu nome.' },
      { field: 'email', message: 'Informe um e-mail válido.' },
      { field: 'password', message: 'A senha precisa ter pelo menos 8 caracteres.' },
    ])
    expect(users).toHaveLength(0)
  })

  it('sem corpo também responde 400, sem quebrar', async () => {
    const response = await request(app).post('/api/auth/register')
    expect(response.status).toBe(400)
  })
})

describe('POST /api/auth/login', () => {
  beforeEach(() => register(valid))

  it('dados certos → 200 com o usuário e o token', async () => {
    const response = await login({ email: ' Ana@Finova.app', password: valid.password })

    expect(response.status).toBe(200)
    expect(response.body.user.email).toBe('ana@finova.app')
    expect(jwt.verify(response.body.token, SECRET).sub).toBe(response.body.user.id)
  })

  it('senha errada ou e-mail inexistente → 401 com a mesma mensagem genérica', async () => {
    const wrongPassword = await login({ email: valid.email, password: 'outra-senha' })
    const unknownEmail = await login({ email: 'ninguem@finova.app', password: valid.password })

    for (const response of [wrongPassword, unknownEmail]) {
      expect(response.status).toBe(401)
      expect(response.body.error).toMatchObject({
        code: 'INVALID_CREDENTIALS',
        message: 'E-mail ou senha incorretos.',
      })
    }
  })

  it('campos vazios → 400', async () => {
    const response = await login({ email: '', password: '' })
    expect(response.status).toBe(400)
    expect(response.body.error.details.map((d) => d.field)).toEqual(['email', 'password'])
  })
})

describe('GET /api/auth/me', () => {
  it('devolve os dados do usuário logado', async () => {
    const { body } = await register(valid)
    const response = await me(body.token)

    expect(response.status).toBe(200)
    expect(response.body.user).toEqual({ ...body.user })
    expect(JSON.stringify(response.body)).not.toContain('passwordHash')
  })

  it('o token vale pelo tempo de JWT_EXPIRES_IN (1 dia)', async () => {
    const { body } = await register(valid)
    const { iat, exp } = jwt.decode(body.token)
    expect(exp - iat).toBe(24 * 60 * 60)
  })

  it('sem token ou com token inválido → 401 INVALID_TOKEN', async () => {
    const withoutToken = await request(app).get('/api/auth/me')
    const otherSecret = await me(jwt.sign({}, 'outro-segredo', { subject: 'user-1' }))
    const garbage = await me('isso-nao-e-um-token')

    for (const response of [withoutToken, otherSecret, garbage]) {
      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('INVALID_TOKEN')
    }
  })

  it('token expirado → 401 TOKEN_EXPIRED', async () => {
    const { body } = await register(valid)
    const expired = jwt.sign({ exp: Math.floor(Date.now() / 1000) - 60 }, SECRET, {
      subject: body.user.id,
    })

    const response = await me(expired)
    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('TOKEN_EXPIRED')
  })

  it('token de uma conta que não existe mais → 401', async () => {
    const token = jwt.sign({}, SECRET, { subject: 'user-apagado', expiresIn: '1h' })
    expect((await me(token)).status).toBe(401)
  })
})

describe('PUT /api/auth/me e PUT /api/auth/password', () => {
  const put = (path, token, body) =>
    request(app).put(path).set('Authorization', `Bearer ${token}`).send(body)

  it('atualiza o perfil; telefone e cidade vazios ficam vazios', async () => {
    const { token } = (await register(valid)).body
    const response = await put('/api/auth/me', token, {
      name: ' Ana Lima ',
      email: 'ANA.LIMA@finova.app',
      phone: '(11) 99999-0000',
      city: 'Campinas, SP',
    })
    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({
      name: 'Ana Lima',
      email: 'ana.lima@finova.app',
      phone: '(11) 99999-0000',
      city: 'Campinas, SP',
    })
    const cleared = await put('/api/auth/me', token, { name: 'Ana', email: 'ana@finova.app' })
    expect(cleared.body.user).toMatchObject({ phone: '', city: '' })
  })

  it('perfil inválido → 400 por campo; e-mail de outra conta → 409', async () => {
    const { token } = (await register(valid)).body
    await register({ ...valid, email: 'bia@finova.app' })
    const invalid = await put('/api/auth/me', token, { name: '', email: 'x', phone: '123' })
    expect(invalid.status).toBe(400)
    expect(invalid.body.error.details.map((d) => d.field)).toEqual(['name', 'email', 'phone'])
    const taken = await put('/api/auth/me', token, { name: 'Ana', email: 'bia@finova.app' })
    expect(taken.status).toBe(409)
  })

  it('troca a senha só com a senha atual certa; a nova vale no login', async () => {
    const { token } = (await register(valid)).body
    const wrong = await put('/api/auth/password', token, {
      currentPassword: 'errada123',
      newPassword: 'nova-senha-1',
    })
    expect(wrong.status).toBe(400)
    expect(wrong.body.error.details).toEqual([
      { field: 'currentPassword', message: 'Senha atual incorreta.' },
    ])
    const short = await put('/api/auth/password', token, {
      currentPassword: 'senha1234',
      newPassword: '123',
    })
    expect(short.body.error.details.map((d) => d.field)).toEqual(['newPassword'])

    const ok = await put('/api/auth/password', token, {
      currentPassword: 'senha1234',
      newPassword: 'nova-senha-1',
    })
    expect(ok.status).toBe(204)
    expect((await login(valid)).status).toBe(401)
    expect((await login({ ...valid, password: 'nova-senha-1' })).status).toBe(200)
  })

  it('sem token → 401', async () => {
    expect((await request(app).put('/api/auth/me').send({})).status).toBe(401)
    expect((await request(app).put('/api/auth/password').send({})).status).toBe(401)
  })
})
