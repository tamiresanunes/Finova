import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'
import { addMonths, currentMonth, today } from '../../src/rules/period.js'
import { createTestUser } from './helpers.js'

const month = currentMonth()
const deadline = `${addMonths(month, 6)}-15`

let owner
let goal
beforeEach(async () => {
  owner = await createTestUser()
  await owner.api.post('/api/transactions', {
    type: 'ENTRADA',
    amount: 5000,
    description: 'Salário',
    date: today(),
    categoryId: 'cat-salario',
  })
  goal = (await owner.api.post('/api/goals', { name: 'Viagem', targetAmount: 2000, deadline })).body
})

const contribute = (body) =>
  owner.api.post(`/api/goals/${goal.id}/contributions`, {
    kind: 'APORTE',
    amount: 300,
    date: today(),
    source: 'TRANSACAO',
    ...body,
  })
const balance = async () => (await owner.api.get('/api/dashboard/summary')).body.balance
const accumulated = async () => (await owner.api.get(`/api/goals/${goal.id}`)).body.accumulated

describe('aportes e resgates (BE12) no banco real', () => {
  it('aporte manual não muda o saldo e não cria transação (RN28.2)', async () => {
    const response = await contribute({ source: 'MANUAL', amount: 500 })

    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({
      goalId: goal.id,
      amount: 500,
      date: today(),
      source: 'MANUAL',
      transactionId: null,
    })
    expect(await balance()).toBe(5000)
    expect(await accumulated()).toBe(500)
  })

  it('aporte do saldo cria uma Saída em "Metas/Reserva" e o saldo diminui (RN28.2)', async () => {
    const { body } = await contribute({ amount: 300 })

    const transaction = await prisma.transaction.findUnique({ where: { id: body.transactionId } })
    expect(transaction).toMatchObject({
      userId: owner.user.id,
      categoryId: 'cat-metas-reserva',
      type: 'SAIDA',
      description: 'Aporte: Viagem',
    })
    expect(Number(transaction.amount)).toBe(300)
    expect(await balance()).toBe(4700)
    expect(await accumulated()).toBe(300)
  })

  it('resgate guarda valor negativo, cria uma Entrada e o saldo aumenta (RN28.3)', async () => {
    await contribute({ amount: 800 })
    const { body } = await contribute({ kind: 'RESGATE', amount: 200 })

    expect(body.amount).toBe(-200)
    const transaction = await prisma.transaction.findUnique({ where: { id: body.transactionId } })
    expect(transaction).toMatchObject({ type: 'ENTRADA', description: 'Resgate: Viagem' })
    expect(Number(transaction.amount)).toBe(200)
    expect(await balance()).toBe(4400) // 5000 − 800 + 200
    expect(await accumulated()).toBe(600)
  })

  it('resgate maior que o acumulado → 400, sem criar nada', async () => {
    await contribute({ source: 'MANUAL', amount: 100 })
    const response = await contribute({ kind: 'RESGATE', amount: 100.01 })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual([
      { field: 'amount', message: 'O resgate não pode passar do valor acumulado.' },
    ])
    expect(await prisma.goalContribution.count({ where: { goalId: goal.id } })).toBe(1)
    expect(await balance()).toBe(5000)
    // Resgatar exatamente o acumulado é permitido
    expect((await contribute({ kind: 'RESGATE', amount: 100, source: 'MANUAL' })).status).toBe(201)
  })

  it('a meta fica Concluída quando o acumulado chega ao alvo (RN28.5)', async () => {
    await contribute({ amount: 1999.99 })
    expect((await owner.api.get(`/api/goals/${goal.id}`)).body.status).not.toBe('CONCLUIDA')
    await contribute({ amount: 0.01, source: 'MANUAL' })
    expect((await owner.api.get(`/api/goals/${goal.id}`)).body).toMatchObject({
      accumulated: 2000,
      status: 'CONCLUIDA',
    })
  })

  it('histórico do mais recente para o mais antigo', async () => {
    await contribute({ amount: 100, date: '2026-09-01', source: 'MANUAL' })
    await contribute({ amount: 200, date: '2026-11-01', source: 'MANUAL' })
    await contribute({ amount: 300, date: '2026-10-01', source: 'MANUAL' })

    const history = (await owner.api.get(`/api/goals/${goal.id}/contributions`)).body
    expect(history.map((c) => [c.date, c.amount])).toEqual([
      ['2026-11-01', 200],
      ['2026-10-01', 300],
      ['2026-09-01', 100],
    ])
  })

  it('excluir um aporte do saldo exclui também a transação, e o saldo volta', async () => {
    const { body } = await contribute({ amount: 300 })
    expect(await balance()).toBe(4700)

    const response = await owner.api.delete(`/api/goals/${goal.id}/contributions/${body.id}`)
    expect(response.status).toBe(204)
    expect(await prisma.transaction.findUnique({ where: { id: body.transactionId } })).toBeNull()
    expect(await prisma.goalContribution.findUnique({ where: { id: body.id } })).toBeNull()
    expect(await balance()).toBe(5000)
    expect(await accumulated()).toBe(0)
  })

  it('editar ou excluir a transação do aporte pela API de transações mantém o aporte coerente (RN28.4)', async () => {
    const { body } = await contribute({ amount: 300 })
    const url = `/api/transactions/${body.transactionId}`
    const transaction = (await owner.api.get(url)).body

    await owner.api.put(url, { ...transaction, amount: 450 })
    expect(await accumulated()).toBe(450)
    expect(await balance()).toBe(4550)

    await owner.api.delete(url)
    expect(await accumulated()).toBe(0)
    expect((await owner.api.get(`/api/goals/${goal.id}/contributions`)).body).toEqual([])
  })

  it('excluir um aporte manual não mexe nas transações', async () => {
    const { body } = await contribute({ source: 'MANUAL' })
    await owner.api.delete(`/api/goals/${goal.id}/contributions/${body.id}`)
    expect(await prisma.transaction.count({ where: { userId: owner.user.id } })).toBe(1)
  })

  it('aporte de outra meta ou inexistente → 404', async () => {
    const other = (
      await owner.api.post('/api/goals', { name: 'Outra', targetAmount: 100, deadline })
    ).body
    const { body } = await contribute({ source: 'MANUAL' })

    const wrongGoal = await owner.api.delete(`/api/goals/${other.id}/contributions/${body.id}`)
    expect(wrongGoal.status).toBe(404)
    expect(wrongGoal.body.error.message).toBe('Aporte não encontrado.')
    expect(await prisma.goalContribution.findUnique({ where: { id: body.id } })).not.toBeNull()
  })

  it('o usuário B não vê, não cria e não exclui aportes nas metas do A: 404', async () => {
    const { body } = await contribute({ source: 'MANUAL' })
    const bruno = await createTestUser()
    const base = `/api/goals/${goal.id}/contributions`

    for (const response of [
      await bruno.api.get(base),
      await bruno.api.post(base, { kind: 'APORTE', amount: 1, date: today(), source: 'MANUAL' }),
      await bruno.api.delete(`${base}/${body.id}`),
    ]) {
      expect(response.status).toBe(404)
      expect(response.body.error.message).toBe('Meta não encontrada.')
    }
    expect(await prisma.goalContribution.count({ where: { goalId: goal.id } })).toBe(1)
  })
})
