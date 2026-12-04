import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'
import { addDays, monthOf, today } from '../../src/rules/period.js'
import { createTestUser } from './helpers.js'

const day0 = today()
const month = monthOf(day0)

let owner
beforeEach(async () => {
  owner = await createTestUser()
})

const alerts = async (api = owner.api) => (await api.get('/api/alerts')).body
const rules = async (api) => (await alerts(api)).map((a) => a.rule)
const createBill = async (dueDate, overrides = {}) =>
  (
    await owner.api.post('/api/bills', {
      type: 'PAGAR',
      description: 'Luz',
      amount: 187.4,
      dueDate,
      categoryId: 'cat-moradia',
      ...overrides,
    })
  ).body

describe('alertas (BE15) no banco real', () => {
  it('sem dados, nenhum alerta', async () => {
    expect(await alerts()).toEqual([])
  })

  it('calcula na hora, com os críticos primeiro e o formato da issue', async () => {
    // Receita de 2 meses atrás: o saldo fica positivo e o mês atual, sem receitas
    await owner.api.post('/api/transactions', {
      type: 'ENTRADA',
      amount: 5000,
      description: 'Salário',
      date: addDays(day0, -62),
      categoryId: 'cat-salario',
    })
    await createBill(addDays(day0, -2)) // vencida → crítico
    await createBill(addDays(day0, 1), { description: 'Internet', amount: 99.9 }) // vencendo
    await owner.api.post('/api/transactions', {
      type: 'SAIDA',
      amount: 50,
      description: 'Mercado',
      date: day0,
      categoryId: 'cat-alimentacao',
    }) // despesa sem receita no mês → mês no vermelho

    const list = await alerts()
    expect(list.map((a) => `${a.severity} ${a.rule}`)).toEqual([
      'CRITICO conta-vencida',
      'ATENCAO conta-vencendo',
      'ATENCAO mes-vermelho',
    ])
    expect(list[0]).toEqual({
      key: expect.stringMatching(new RegExp(`^conta-vencida:.+:${month}$`)),
      rule: 'conta-vencida',
      severity: 'CRITICO',
      title: 'Conta vencida: Luz',
      message: 'R$ 187,40 a pagar, vencida há 2 dias.',
      link: '/contas',
    })
  })

  it('o alerta some sozinho quando a condição deixa de existir', async () => {
    const bill = await createBill(addDays(day0, -2))
    expect(await rules()).toContain('conta-vencida')

    await owner.api.post(`/api/bills/${bill.id}/pay`, { paidAt: day0, amount: 187.4 })
    expect(await rules()).not.toContain('conta-vencida')
  })

  it('dispensar → 204; o alerta não volta enquanto a chave for a mesma', async () => {
    await createBill(addDays(day0, 2))
    const before = await alerts()
    const alert = before.find((a) => a.rule === 'conta-vencendo')

    const response = await owner.api.post(`/api/alerts/${alert.key}/dismiss`)
    expect(response.status).toBe(204)
    const after = await alerts()
    expect(after.map((a) => a.key)).not.toContain(alert.key)
    expect(after).toHaveLength(before.length - 1) // os outros continuam
    // Dispensar de novo não dá erro
    expect((await owner.api.post(`/api/alerts/${alert.key}/dismiss`)).status).toBe(204)

    // A chave inclui o mês: a mesma conta, no mês seguinte, teria outra chave
    expect(alert.key.endsWith(`:${month}`)).toBe(true)
    expect(await prisma.dismissedAlert.count({ where: { userId: owner.user.id } })).toBe(1)
  })

  it('chave inválida → 400', async () => {
    expect((await owner.api.post('/api/alerts/qualquer-coisa/dismiss')).status).toBe(400)
  })

  it('as Configurações desligam os avisos de gasto alto e de metas, mas não os de contas', async () => {
    await createBill(addDays(day0, -2))
    await owner.api.post('/api/transactions', {
      type: 'SAIDA',
      amount: 50,
      description: 'Mercado',
      date: day0,
      categoryId: 'cat-alimentacao',
    })
    expect(await rules()).toContain('mes-vermelho')

    await prisma.user.update({
      where: { id: owner.user.id },
      data: { settings: { spendingAlerts: false, goalReminders: false } },
    })
    const after = await rules()
    expect(after).not.toContain('mes-vermelho')
    expect(after).toContain('conta-vencida')
  })

  it('cada usuário vê só os próprios alertas, e dispensar não afeta o outro', async () => {
    await createBill(addDays(day0, 2))
    const bruno = await createTestUser()
    expect(await alerts(bruno.api)).toEqual([])

    const before = await alerts()
    await bruno.api.post(`/api/alerts/${before[0].key}/dismiss`)
    expect(await alerts()).toEqual(before)
  })
})
