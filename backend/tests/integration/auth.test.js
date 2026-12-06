import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { describe, expect, it } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'
import { anonymous, createTestUser, day } from './helpers.js'

const SECRET = 'segredo-so-para-os-testes'

describe('cadastro e login (BE03) no banco real', () => {
  it('o cadastro grava o e-mail em minúsculas e a senha com bcrypt custo 10', async () => {
    const { user } = await createTestUser({ email: '  ANA@Teste.Finova ' })
    const saved = await prisma.user.findUnique({ where: { id: user.id } })

    expect(saved.email).toBe('ana@teste.finova')
    expect(bcrypt.getRounds(saved.passwordHash)).toBe(10)
    expect(await bcrypt.compare('senha1234', saved.passwordHash)).toBe(true)
  })

  it('e-mail já cadastrado → 409, mesmo com outras maiúsculas', async () => {
    await createTestUser({ email: 'repetido@teste.finova' })
    const response = await anonymous()
      .post('/api/auth/register')
      .send({ name: 'Outro', email: 'REPETIDO@teste.finova', password: 'senha1234' })

    expect(response.status).toBe(409)
    expect(await prisma.user.count({ where: { email: 'repetido@teste.finova' } })).toBe(1)
  })

  it('login certo → token que abre o /me; senha errada → 401', async () => {
    const { user, password } = await createTestUser()
    const ok = await anonymous().post('/api/auth/login').send({ email: user.email, password })
    const wrong = await anonymous()
      .post('/api/auth/login')
      .send({ email: user.email, password: 'errada123' })

    expect(ok.status).toBe(200)
    const me = await anonymous().get('/api/auth/me').set('Authorization', `Bearer ${ok.body.token}`)
    expect(me.body.user).toMatchObject({ id: user.id, email: user.email })
    expect(JSON.stringify(me.body)).not.toContain('passwordHash')
    expect(wrong.status).toBe(401)
  })

  it('token expirado → 401 TOKEN_EXPIRED', async () => {
    const { user } = await createTestUser()
    const expired = jwt.sign({ exp: Math.floor(Date.now() / 1000) - 1 }, SECRET, {
      subject: user.id,
    })
    const response = await anonymous().get('/api/auth/me').set('Authorization', `Bearer ${expired}`)
    expect(response.body.error.code).toBe('TOKEN_EXPIRED')
  })

  it('token de uma conta excluída deixa de valer', async () => {
    const { user, api } = await createTestUser()
    await prisma.user.delete({ where: { id: user.id } })
    expect((await api.get('/api/auth/me')).status).toBe(401)
  })
})

describe('perfil e senha (BE19) no banco real', () => {
  it('edita o perfil, recusa o e-mail de outra conta e mantém o novo no /me', async () => {
    const owner = await createTestUser()
    const other = await createTestUser()
    const taken = await owner.api.put('/api/auth/me', { name: 'Ana', email: other.user.email })
    expect(taken.status).toBe(409)

    const email = `novo-${Date.now()}@teste.finova`
    const saved = await owner.api.put('/api/auth/me', {
      name: 'Ana Lima',
      email: email.toUpperCase(),
      phone: '(51) 3333-4444',
      city: 'Bagé, RS',
    })
    expect(saved.status).toBe(200)
    expect((await owner.api.get('/api/auth/me')).body.user).toMatchObject({
      name: 'Ana Lima',
      email,
      phone: '(51) 3333-4444',
      city: 'Bagé, RS',
    })
  })

  it('troca a senha com bcrypt; a antiga deixa de entrar e a nova entra', async () => {
    const { user, password, api } = await createTestUser()
    const response = await api.put('/api/auth/password', {
      currentPassword: password,
      newPassword: 'outra-senha-9',
    })
    expect(response.status).toBe(204)
    const saved = await prisma.user.findUnique({ where: { id: user.id } })
    expect(await bcrypt.compare('outra-senha-9', saved.passwordHash)).toBe(true)

    const loginWith = (pw) =>
      anonymous().post('/api/auth/login').send({ email: user.email, password: pw })
    expect((await loginWith(password)).status).toBe(401)
    expect((await loginWith('outra-senha-9')).status).toBe(200)
  })
})

describe('isolamento entre usuários (BE04) no banco real', () => {
  async function seedOwnData(api) {
    const category = (
      await api.post('/api/categories', { name: 'Pets', type: 'SAIDA', color: '#ec4899' })
    ).body
    const transaction = (
      await api.post('/api/transactions', {
        type: 'SAIDA',
        amount: 80,
        description: 'Ração',
        date: '2026-11-10',
        categoryId: category.id,
      })
    ).body
    return { category, transaction }
  }

  it('o usuário A não lê, não edita e não exclui as categorias e transações do B', async () => {
    const ana = await createTestUser()
    const bruno = await createTestUser()
    const { category, transaction } = await seedOwnData(bruno.api)

    const responses = [
      await ana.api.get(`/api/transactions/${transaction.id}`),
      await ana.api.put(`/api/transactions/${transaction.id}`, {
        type: 'SAIDA',
        amount: 1,
        description: 'Invadida',
        date: '2026-11-10',
        categoryId: 'cat-alimentacao',
      }),
      await ana.api.delete(`/api/transactions/${transaction.id}`),
      await ana.api.put(`/api/categories/${category.id}`, { name: 'X', color: '#000000' }),
      await ana.api.delete(`/api/categories/${category.id}`),
    ]
    for (const response of responses) expect(response.status).toBe(404)

    // Nem na listagem, nem usando a categoria dele numa transação própria
    expect((await ana.api.get('/api/transactions')).body.meta.total).toBe(0)
    expect((await ana.api.get('/api/categories')).body.some((c) => c.id === category.id)).toBe(
      false,
    )
    const usingOthersCategory = await ana.api.post('/api/transactions', {
      type: 'SAIDA',
      amount: 10,
      description: 'Teste',
      date: '2026-11-10',
      categoryId: category.id,
    })
    expect(usingOthersCategory.status).toBe(400)

    // Os dados do B continuam iguais
    const saved = await prisma.transaction.findUnique({ where: { id: transaction.id } })
    expect(saved).toMatchObject({ description: 'Ração', date: day('2026-11-10') })
    expect(Number(saved.amount)).toBe(80)
    expect(await prisma.category.findUnique({ where: { id: category.id } })).toMatchObject({
      name: 'Pets',
    })
  })
})
