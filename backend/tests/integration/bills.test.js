import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'
import { addMonthsToDate, today } from '../../src/rules/period.js'
import { createTestUser } from './helpers.js'

const day0 = today()
const inDays = (days) => {
  const date = new Date(`${day0}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

let owner
beforeEach(async () => {
  owner = await createTestUser()
})

const bill = (overrides = {}) => ({
  type: 'PAGAR',
  description: 'Internet',
  amount: 99.9,
  dueDate: inDays(5),
  categoryId: 'cat-moradia',
  ...overrides,
})
const create = async (overrides) => (await owner.api.post('/api/bills', bill(overrides))).body
const pay = (id, body = { paidAt: day0, amount: 99.9 }) =>
  owner.api.post(`/api/bills/${id}/pay`, body)
const balance = async () => (await owner.api.get('/api/dashboard/summary')).body.balance

describe('contas a pagar e a receber (BE14) no banco real', () => {
  it('cria com status e dias até o vencimento calculados', async () => {
    const response = await owner.api.post('/api/bills', bill({ description: '  Internet ' }))

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: expect.any(String),
      ...bill(),
      recurring: false,
      paidAt: null,
      transactionId: null,
      status: 'PENDENTE',
      daysUntilDue: 5,
    })
  })

  it('a categoria precisa ser do tipo da conta: A pagar → despesa; A receber → receita', async () => {
    const wrong = await owner.api.post('/api/bills', bill({ categoryId: 'cat-salario' }))
    const goals = await owner.api.post('/api/bills', bill({ categoryId: 'cat-metas-reserva' }))
    expect(wrong.status).toBe(400)
    expect(wrong.body.error.details[0].message).toBe(
      'Escolha uma categoria do mesmo tipo da conta.',
    )
    expect(goals.status).toBe(400)

    const receive = await owner.api.post(
      '/api/bills',
      bill({ type: 'RECEBER', description: 'Cliente', categoryId: 'cat-freelance' }),
    )
    expect(receive.status).toBe(201)
  })

  it('lista pelo vencimento e filtra por tipo e status (RN27.1, RN27.2)', async () => {
    const overdue = await create({ description: 'Luz', dueDate: inDays(-3) })
    const dueToday = await create({ description: 'Água', dueDate: day0 })
    const later = await create({ description: 'Aluguel', dueDate: inDays(10) })
    const toReceive = await create({
      type: 'RECEBER',
      description: 'Cliente',
      categoryId: 'cat-freelance',
      dueDate: inDays(2),
    })
    const paid = await create({ description: 'Escola', dueDate: inDays(-10) })
    await pay(paid.id)

    const ids = async (query = '') =>
      (await owner.api.get(`/api/bills${query}`)).body.map((b) => b.id)
    expect(await ids()).toEqual([paid.id, overdue.id, dueToday.id, toReceive.id, later.id])
    expect(await ids('?type=RECEBER')).toEqual([toReceive.id])
    expect(await ids('?status=VENCIDA')).toEqual([overdue.id])
    expect(await ids('?status=PENDENTE')).toEqual([dueToday.id, toReceive.id, later.id])
    expect(await ids('?status=PAGA')).toEqual([paid.id])
    expect(await ids('?type=PAGAR&status=PENDENTE')).toEqual([dueToday.id, later.id])

    const all = (await owner.api.get('/api/bills')).body
    expect(all.find((b) => b.id === overdue.id)).toMatchObject({
      status: 'VENCIDA',
      daysUntilDue: -3,
    })
    expect(all.find((b) => b.id === dueToday.id)).toMatchObject({
      status: 'PENDENTE',
      daysUntilDue: 0,
    })
  })

  it('resumo: a pagar e a receber não pagas (vencidas incluídas) e o total vencido', async () => {
    await create({ amount: 187.4, dueDate: inDays(-3) }) // a pagar, vencida
    await create({ amount: 1800, dueDate: inDays(10) }) // a pagar, pendente
    await create({
      type: 'RECEBER',
      categoryId: 'cat-freelance',
      amount: 1200,
      dueDate: inDays(-1),
    })
    const paid = await create({ amount: 50, dueDate: inDays(-5) })
    await pay(paid.id, { paidAt: day0, amount: 50 })

    expect((await owner.api.get('/api/bills/summary')).body).toEqual({
      toPayPending: 1987.4,
      toReceivePending: 1200,
      overdue: 1387.4,
    })
  })

  it('pagar cria a Saída, preenche paidAt e transactionId e o saldo diminui (RN26.1)', async () => {
    const { id } = await create()
    const response = await pay(id, { paidAt: day0, amount: 105.5 }) // valor pago diferente do previsto

    expect(response.status).toBe(201)
    expect(response.body.bill).toMatchObject({ paidAt: day0, status: 'PAGA' })
    expect(response.body.transaction).toMatchObject({
      id: response.body.bill.transactionId,
      type: 'SAIDA',
      amount: 105.5,
      description: 'Internet',
      date: day0,
      categoryId: 'cat-moradia',
    })
    expect(response.body.nextBill).toBeNull()
    expect(await balance()).toBe(-105.5)
  })

  it('receber cria uma Entrada e o saldo aumenta', async () => {
    const { id } = await create({ type: 'RECEBER', categoryId: 'cat-freelance', amount: 1200 })
    const { body } = await pay(id, { paidAt: day0, amount: 1200 })
    expect(body.transaction.type).toBe('ENTRADA')
    expect(await balance()).toBe(1200)
  })

  it('conta recorrente cria a do mês seguinte; dia 31 vira o último dia do mês (RN25.3)', async () => {
    const { id } = await create({ recurring: true, dueDate: '2027-01-31' })
    const { body } = await pay(id)

    expect(body.nextBill).toMatchObject({
      dueDate: '2027-02-28',
      recurring: true,
      paidAt: null,
      transactionId: null,
      description: 'Internet',
      amount: 99.9,
    })
    expect(addMonthsToDate('2027-02-28', 1)).toBe('2027-03-28') // a partir daí, segue a data nova
    expect(await prisma.bill.count({ where: { userId: owner.user.id } })).toBe(2)
  })

  it('pagar uma conta já paga → 409, também com dois pedidos ao mesmo tempo', async () => {
    const first = await create({ recurring: true })
    await pay(first.id)
    const again = await pay(first.id)
    expect(again.status).toBe(409)
    expect(again.body.error.code).toBe('BILL_ALREADY_PAID')

    const second = await create({ description: 'Luz' })
    const responses = await Promise.all([pay(second.id), pay(second.id)])
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409])
    // Só uma transação para cada conta, e só uma conta seguinte (da recorrente)
    expect(await prisma.transaction.count({ where: { userId: owner.user.id } })).toBe(2)
    expect(await prisma.bill.count({ where: { userId: owner.user.id } })).toBe(3)
  })

  it('excluir a transação do pagamento faz a conta voltar para Pendente (RN22.4)', async () => {
    const { id } = await create()
    const { body } = await pay(id)
    await owner.api.delete(`/api/transactions/${body.transaction.id}`)

    const [back] = (await owner.api.get('/api/bills')).body
    expect(back).toMatchObject({ id, paidAt: null, transactionId: null, status: 'PENDENTE' })
    expect((await pay(id)).status).toBe(201) // pode ser paga de novo
  })

  it('pagar de novo uma recorrente que voltou para Pendente reaproveita a do mês seguinte (#120)', async () => {
    const { id } = await create({ recurring: true, dueDate: '2027-01-10' })
    const first = (await pay(id)).body
    await owner.api.delete(`/api/transactions/${first.transaction.id}`)

    const again = await pay(id)
    expect(again.status).toBe(201)
    expect(again.body.nextBill).toMatchObject({ id: first.nextBill.id, dueDate: '2027-02-10' })
    expect(await prisma.bill.count({ where: { userId: owner.user.id } })).toBe(2)
  })

  it('excluir uma conta paga mantém a transação', async () => {
    const { id } = await create()
    const { body } = await pay(id)

    expect((await owner.api.delete(`/api/bills/${id}`)).status).toBe(204)
    expect(await prisma.bill.findUnique({ where: { id } })).toBeNull()
    expect(
      await prisma.transaction.findUnique({ where: { id: body.transaction.id } }),
    ).not.toBeNull()
  })

  it('edita os dados da conta', async () => {
    const { id } = await create()
    const edited = await owner.api.put(`/api/bills/${id}`, bill({ amount: 119.9, recurring: true }))
    expect(edited.body).toMatchObject({ amount: 119.9, recurring: true })
  })

  it('o usuário B não vê, não edita, não paga e não exclui as contas do A: 404', async () => {
    const { id } = await create()
    const bruno = await createTestUser()

    expect((await bruno.api.get('/api/bills')).body).toEqual([])
    expect((await bruno.api.get('/api/bills/summary')).body.toPayPending).toBe(0)
    for (const response of [
      await bruno.api.put(`/api/bills/${id}`, bill()),
      await bruno.api.post(`/api/bills/${id}/pay`, { paidAt: day0, amount: 1 }),
      await bruno.api.delete(`/api/bills/${id}`),
    ]) {
      expect(response.status).toBe(404)
      expect(response.body.error.message).toBe('Conta não encontrada.')
    }
    expect(await prisma.bill.findUnique({ where: { id } })).toMatchObject({ paidAt: null })
  })
})
