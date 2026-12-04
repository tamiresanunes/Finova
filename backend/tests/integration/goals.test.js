import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'
import { addMonths, today } from '../../src/rules/period.js'
import { createTestUser, day } from './helpers.js'

const inMonths = (months) => `${addMonths(today().slice(0, 7), months)}-15`
const trip = { name: 'Viagem', targetAmount: 5000, deadline: inMonths(6) }

let owner
beforeEach(async () => {
  owner = await createTestUser()
})

/** Aporte (> 0) ou resgate (< 0) direto no banco, como a BE12 vai gravar. */
const contribute = (goalId, amount, source = 'MANUAL') =>
  prisma.goalContribution.create({
    data: { goalId, amount, date: day(today()), source },
  })

describe('metas (BE11) no banco real', () => {
  it('cria com os valores calculados: acumulado, progresso, falta, esperado e status', async () => {
    const response = await owner.api.post('/api/goals', { ...trip, name: '  Viagem ' })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: expect.any(String),
      name: 'Viagem',
      targetAmount: 5000,
      deadline: trip.deadline,
      createdAt: expect.any(String),
      accumulated: 0,
      progressPercent: 0,
      remaining: 5000,
      expectedProgressPercent: 0,
      status: 'EM_DIA',
    })
  })

  it('initialAmount vira um aporte manual de hoje, sem criar transação', async () => {
    const { body } = await owner.api.post('/api/goals', { ...trip, initialAmount: 1250 })

    expect(body).toMatchObject({ accumulated: 1250, progressPercent: 25, remaining: 3750 })
    const contributions = await prisma.goalContribution.findMany({ where: { goalId: body.id } })
    expect(contributions).toHaveLength(1)
    expect(contributions[0]).toMatchObject({ source: 'MANUAL', transactionId: null })
    expect(contributions[0].date).toEqual(day(today()))
    expect(await prisma.transaction.count({ where: { userId: owner.user.id } })).toBe(0)
  })

  it('ao criar, prazo no passado → 400; dados inválidos → 400 com cada campo', async () => {
    const past = await owner.api.post('/api/goals', { ...trip, deadline: '2020-01-01' })
    expect(past.status).toBe(400)
    expect(past.body.error.details).toEqual([
      { field: 'deadline', message: 'O prazo não pode estar no passado.' },
    ])
    const invalid = await owner.api.post('/api/goals', { name: '', targetAmount: 0 })
    expect(invalid.body.error.details.map((d) => d.field)).toEqual([
      'name',
      'targetAmount',
      'deadline',
    ])
    expect(await prisma.goal.count({ where: { userId: owner.user.id } })).toBe(0)
  })

  it('o acumulado soma aportes e desconta resgates (RN28.1)', async () => {
    const { body } = await owner.api.post('/api/goals', trip)
    await contribute(body.id, 1000)
    await contribute(body.id, 600, 'TRANSACAO')
    await contribute(body.id, -200.5)

    expect((await owner.api.get(`/api/goals/${body.id}`)).body).toMatchObject({
      accumulated: 1399.5,
      remaining: 3600.5,
    })
  })

  it('edita nome, alvo e prazo (prazo no passado é aceito ao editar)', async () => {
    const { body } = await owner.api.post('/api/goals', { ...trip, initialAmount: 1000 })
    const edited = await owner.api.put(`/api/goals/${body.id}`, {
      name: 'Viagem ao Chile',
      targetAmount: 2000,
      deadline: '2026-01-10',
    })

    expect(edited.status).toBe(200)
    expect(edited.body).toMatchObject({
      name: 'Viagem ao Chile',
      targetAmount: 2000,
      deadline: '2026-01-10',
      progressPercent: 50,
      status: 'ATRASADA', // prazo passou sem chegar ao alvo
    })
  })

  it('status: concluída, atrasada e em dia, e o filtro ?status=', async () => {
    const done = (
      await owner.api.post('/api/goals', { ...trip, name: 'Feita', initialAmount: 5000 })
    ).body
    const late = (await owner.api.post('/api/goals', { ...trip, name: 'Atrasada' })).body
    await prisma.goal.update({ where: { id: late.id }, data: { deadline: day('2026-01-01') } })
    const onTrack = (await owner.api.post('/api/goals', { ...trip, name: 'Em dia' })).body

    const all = (await owner.api.get('/api/goals')).body
    expect(Object.fromEntries(all.map((g) => [g.name, g.status]))).toEqual({
      Feita: 'CONCLUIDA',
      Atrasada: 'ATRASADA',
      'Em dia': 'EM_DIA',
    })
    expect(all[0].id).toBe(late.id) // ordenadas pelo prazo

    const ids = async (status) =>
      (await owner.api.get(`/api/goals?status=${status}`)).body.map((g) => g.id).sort()
    expect(await ids('completed')).toEqual([done.id])
    expect(await ids('active')).toEqual([late.id, onTrack.id].sort())
  })

  it('excluir apaga a meta e os aportes, mas as transações continuam no extrato', async () => {
    const { body } = await owner.api.post('/api/goals', trip)
    const transaction = await prisma.transaction.create({
      data: {
        userId: owner.user.id,
        categoryId: 'cat-metas-reserva',
        type: 'SAIDA',
        amount: 600,
        description: 'Aporte: Viagem',
        date: day(today()),
      },
    })
    await prisma.goalContribution.create({
      data: {
        goalId: body.id,
        amount: 600,
        date: transaction.date,
        source: 'TRANSACAO',
        transactionId: transaction.id,
      },
    })

    expect((await owner.api.delete(`/api/goals/${body.id}`)).status).toBe(204)
    expect(await prisma.goal.findUnique({ where: { id: body.id } })).toBeNull()
    expect(await prisma.goalContribution.count({ where: { goalId: body.id } })).toBe(0)
    expect(await prisma.transaction.findUnique({ where: { id: transaction.id } })).not.toBeNull()
    expect((await owner.api.get(`/api/goals/${body.id}`)).status).toBe(404)
  })

  it('o usuário B não vê, não edita e não exclui as metas do A: 404', async () => {
    const { body } = await owner.api.post('/api/goals', trip)
    const bruno = await createTestUser()

    expect((await bruno.api.get('/api/goals')).body).toEqual([])
    for (const response of [
      await bruno.api.get(`/api/goals/${body.id}`),
      await bruno.api.put(`/api/goals/${body.id}`, trip),
      await bruno.api.delete(`/api/goals/${body.id}`),
    ]) {
      expect(response.status).toBe(404)
      expect(response.body.error.message).toBe('Meta não encontrada.')
    }
    expect(await prisma.goal.findUnique({ where: { id: body.id } })).toMatchObject({
      name: 'Viagem',
    })
  })
})
