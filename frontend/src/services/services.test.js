import { beforeEach, describe, expect, it } from 'vitest'
import { writeSession } from '../auth/session.js'
import { GOALS_CATEGORY_ID } from '../mocks/categories.js'
import { loadDb, resetMockData, setMockFailure } from '../mocks/db.js'
import { DEMO_USER } from '../mocks/seed.js'
import { today } from '../utils/date.js'
import {
  alertService,
  authService,
  billService,
  budgetService,
  categoryService,
  DEFAULT_SETTINGS,
  goalService,
  settingsService,
  transactionService,
} from './index.js'
import { mockToken } from './request.js'

const signInAsDemo = () =>
  writeSession({ user: { id: DEMO_USER.id }, token: mockToken(DEMO_USER.id) })

const allTransactions = async () => (await transactionService.list({ pageSize: 0 })).items

const balanceOf = (transactions) =>
  transactions.reduce((sum, t) => sum + (t.type === 'ENTRADA' ? t.amount : -t.amount), 0)

const expense = {
  type: 'SAIDA',
  amount: 42.5,
  description: 'Pão de queijo',
  date: '2026-11-20',
  categoryId: 'cat-alimentacao',
}

beforeEach(signInAsDemo)

describe('requisições simuladas', () => {
  it('exigem uma sessão válida', async () => {
    writeSession(null)
    await expect(transactionService.list()).rejects.toMatchObject({ status: 401 })
  })

  it('podem falhar de propósito para testar as telas de erro', async () => {
    setMockFailure(true)
    await expect(categoryService.list()).rejects.toMatchObject({ status: 500 })
    setMockFailure(false)
    await expect(categoryService.list()).resolves.toBeInstanceOf(Array)
  })

  it('salvam no localStorage e podem voltar aos dados iniciais', async () => {
    const created = await transactionService.create(expense)
    expect(loadDb().userData[DEMO_USER.id].transactions.some((t) => t.id === created.id)).toBe(true)

    resetMockData()
    await expect(transactionService.get(created.id)).rejects.toMatchObject({ status: 404 })
  })

  it('devolvem cópias: mudar o resultado não muda o banco', async () => {
    const [first] = await allTransactions()
    first.amount = 999999
    expect((await transactionService.get(first.id)).amount).not.toBe(999999)
  })
})

describe('authService', () => {
  it('entra com o usuário de demonstração', async () => {
    const session = await authService.login({
      email: DEMO_USER.email,
      password: DEMO_USER.password,
    })
    expect(session).toMatchObject({
      user: { id: DEMO_USER.id, name: DEMO_USER.name, email: DEMO_USER.email },
      token: mockToken(DEMO_USER.id),
    })
  })

  it('recusa dados errados com mensagem genérica', async () => {
    await expect(
      authService.login({ email: DEMO_USER.email, password: 'errada123' }),
    ).rejects.toMatchObject({
      status: 401,
      message: 'E-mail ou senha incorretos.',
    })
  })

  it('cadastra um usuário novo, sem dados, e recusa e-mail repetido ou senha curta', async () => {
    const input = { name: 'Bruno Lima', email: 'Bruno@Exemplo.com', password: '12345678' }
    const session = await authService.register(input)
    expect(session.user.email).toBe('bruno@exemplo.com')

    writeSession(session)
    expect(await allTransactions()).toEqual([])
    expect(await authService.me()).toEqual(session.user)

    await expect(authService.register(input)).rejects.toMatchObject({ status: 409 })
    await expect(
      authService.register({ ...input, email: 'c@d.com', password: '123' }),
    ).rejects.toMatchObject({
      status: 400,
      fields: { password: expect.any(String) },
    })
  })
})

describe('authService.requestPasswordReset', () => {
  it('responde igual com ou sem conta, e recusa e-mail inválido', async () => {
    writeSession(null)
    await expect(
      authService.requestPasswordReset({ email: DEMO_USER.email }),
    ).resolves.toBeUndefined()
    await expect(
      authService.requestPasswordReset({ email: 'ninguem@x.com' }),
    ).resolves.toBeUndefined()
    await expect(authService.requestPasswordReset({ email: 'x@' })).rejects.toMatchObject({
      status: 400,
    })
  })
})

describe('categoryService', () => {
  it('filtra por tipo, sem a categoria do sistema', async () => {
    const expenses = await categoryService.list({ type: 'SAIDA' })
    expect(expenses).toHaveLength(9)
    expect(expenses.some((c) => c.isSystem)).toBe(false)
  })

  it('não deixa repetir nome no mesmo tipo nem alterar as padrão', async () => {
    await expect(
      categoryService.create({ name: 'lazer', type: 'SAIDA', color: '#4f46e5' }),
    ).rejects.toMatchObject({ status: 400, fields: { name: expect.any(String) } })
    await expect(categoryService.remove('cat-lazer')).rejects.toMatchObject({ status: 403 })
  })

  it('não exclui categoria em uso e informa quantos itens a usam', async () => {
    const pets = await categoryService.create({ name: 'Pets', type: 'SAIDA', color: '#4f46e5' })
    await transactionService.create({ ...expense, categoryId: pets.id })
    await expect(categoryService.remove(pets.id)).rejects.toMatchObject({
      status: 409,
      message: 'Esta categoria é usada em 1 item.',
    })
  })
})

describe('transactionService', () => {
  it('lista por data decrescente, 20 por página', async () => {
    const page = await transactionService.list()
    expect(page.items).toHaveLength(20)
    expect(page.total).toBeGreaterThan(20)
    const dates = page.items.map((t) => t.date)
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it('busca sem diferenciar maiúsculas e acentos e filtra por valor', async () => {
    const { items } = await transactionService.list({ q: 'SALARIO', pageSize: 0 })
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((t) => t.description === 'Salário')).toBe(true)

    const filtered = await transactionService.list({
      minAmount: 1000,
      maxAmount: 2000,
      pageSize: 0,
    })
    expect(filtered.items.every((t) => t.amount >= 1000 && t.amount <= 2000)).toBe(true)
  })

  it('valida os campos obrigatórios, o valor e a categoria do tipo certo', async () => {
    await expect(
      transactionService.create({
        ...expense,
        amount: 0,
        description: ' ',
        categoryId: 'cat-salario',
      }),
    ).rejects.toMatchObject({
      status: 400,
      fields: {
        amount: expect.any(String),
        description: expect.any(String),
        categoryId: expect.any(String),
      },
    })
    await expect(
      transactionService.create({ ...expense, categoryId: GOALS_CATEGORY_ID }),
    ).rejects.toMatchObject({ status: 400 })
  })

  it('cria, edita e exclui', async () => {
    const created = await transactionService.create(expense)
    const updated = await transactionService.update(created.id, { ...expense, amount: 50 })
    expect(updated.amount).toBe(50)
    await transactionService.remove(created.id)
    await expect(transactionService.get(created.id)).rejects.toMatchObject({ status: 404 })
  })

  it('editar ou excluir a transação de um aporte muda o aporte (RN28.4 e RN22.3)', async () => {
    const [goal] = await goalService.list()
    const contribution = await goalService.addContribution(goal.id, {
      kind: 'APORTE',
      amount: 100,
      date: today(),
      source: 'TRANSACAO',
    })
    const transaction = await transactionService.get(contribution.transactionId)

    await transactionService.update(transaction.id, { ...transaction, amount: 300 })
    expect((await goalService.get(goal.id)).accumulated).toBe(goal.accumulated + 300)

    await transactionService.remove(transaction.id)
    expect((await goalService.get(goal.id)).accumulated).toBe(goal.accumulated)
  })

  it('excluir a transação de um pagamento devolve a conta para pendente (RN22.4)', async () => {
    const paid = (await billService.list()).find((b) => b.paidAt)
    await transactionService.remove(paid.transactionId)
    const bill = (await billService.list()).find((b) => b.id === paid.id)
    expect(bill).toMatchObject({ paidAt: null, transactionId: null })
  })
})

describe('goalService', () => {
  const newGoal = { name: 'Bicicleta', targetAmount: 2000, deadline: '2099-12-31' }

  it('cria meta com valor inicial como aporte manual, sem mexer no saldo', async () => {
    const before = balanceOf(await allTransactions())
    const goal = await goalService.create({ ...newGoal, initialAmount: 250 })
    // Mesmo formato da API: progresso, quanto falta e status já calculados
    expect(goal).toMatchObject({
      accumulated: 250,
      progressPercent: 12.5,
      remaining: 1750,
      status: 'EM_DIA',
    })
    expect(await goalService.listContributions(goal.id)).toEqual([
      expect.objectContaining({ amount: 250, source: 'MANUAL', transactionId: null }),
    ])
    expect(balanceOf(await allTransactions())).toBe(before)
  })

  it('não aceita valor inicial maior que o alvo', async () => {
    await expect(goalService.create({ ...newGoal, initialAmount: 2500 })).rejects.toMatchObject({
      status: 400,
      fields: { initialAmount: 'O valor já guardado não pode passar do valor alvo.' },
    })
  })

  it('não aceita prazo no passado nem valor alvo zero', async () => {
    await expect(
      goalService.create({ ...newGoal, targetAmount: 0, deadline: '2000-01-01' }),
    ).rejects.toMatchObject({
      status: 400,
      fields: { targetAmount: expect.any(String), deadline: expect.any(String) },
    })
  })

  it('aporte do saldo cria uma Saída e resgate cria uma Entrada em Metas/Reserva', async () => {
    const goal = await goalService.create(newGoal)
    const before = balanceOf(await allTransactions())

    await goalService.addContribution(goal.id, {
      kind: 'APORTE',
      amount: 500,
      date: today(),
      source: 'TRANSACAO',
    })
    await goalService.addContribution(goal.id, {
      kind: 'RESGATE',
      amount: 200,
      date: today(),
      source: 'TRANSACAO',
    })

    const transactions = await allTransactions()
    expect(balanceOf(transactions)).toBeCloseTo(before - 300)
    expect(
      transactions.filter((t) => t.categoryId === GOALS_CATEGORY_ID && t.date === today()),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'SAIDA', amount: 500, description: 'Aporte: Bicicleta' }),
        expect.objectContaining({
          type: 'ENTRADA',
          amount: 200,
          description: 'Resgate: Bicicleta',
        }),
      ]),
    )
    expect((await goalService.get(goal.id)).accumulated).toBe(300)
  })

  it('não deixa resgatar mais do que o acumulado', async () => {
    const goal = await goalService.create({ ...newGoal, initialAmount: 100 })
    await expect(
      goalService.addContribution(goal.id, {
        kind: 'RESGATE',
        amount: 150,
        date: today(),
        source: 'MANUAL',
      }),
    ).rejects.toMatchObject({ status: 400, fields: { amount: expect.any(String) } })
  })

  it('excluir um aporte exclui a transação; excluir a meta mantém as transações', async () => {
    const goal = await goalService.create(newGoal)
    const first = await goalService.addContribution(goal.id, {
      kind: 'APORTE',
      amount: 100,
      date: today(),
      source: 'TRANSACAO',
    })
    const second = await goalService.addContribution(goal.id, {
      kind: 'APORTE',
      amount: 80,
      date: today(),
      source: 'TRANSACAO',
    })

    await goalService.removeContribution(goal.id, first.id)
    await expect(transactionService.get(first.transactionId)).rejects.toMatchObject({ status: 404 })

    await goalService.remove(goal.id)
    await expect(transactionService.get(second.transactionId)).resolves.toBeTruthy()
  })
})

describe('budgetService', () => {
  it('salva os limites do mês substituindo os anteriores', async () => {
    const saved = await budgetService.save('2030-01', [
      { categoryId: 'cat-lazer', limit: 200 },
      { categoryId: 'cat-moradia', limit: 1500 },
    ])
    // Mesmo formato da API: cada limite com a categoria, o gasto, % e status
    expect(saved.items.map((item) => item.category.id)).toEqual(['cat-lazer', 'cat-moradia'])
    expect(saved.totals).toMatchObject({ limit: 1700, spent: 0, remaining: 1700 })

    await budgetService.save('2030-01', [{ categoryId: 'cat-lazer', limit: 250 }])
    expect((await budgetService.get('2030-01')).items).toEqual([
      expect.objectContaining({
        category: expect.objectContaining({ id: 'cat-lazer' }),
        limit: 250,
        spent: 0,
        status: 'DENTRO',
      }),
    ])
  })

  it('recusa limite ≤ 0, categoria repetida, de receita ou do sistema', async () => {
    await expect(
      budgetService.save('2030-01', [
        { categoryId: 'cat-lazer', limit: 0 },
        { categoryId: 'cat-moradia', limit: 100 },
        { categoryId: 'cat-moradia', limit: 200 },
        { categoryId: 'cat-salario', limit: 100 },
        { categoryId: GOALS_CATEGORY_ID, limit: 100 },
      ]),
    ).rejects.toMatchObject({
      status: 400,
      fields: {
        'cat-lazer': expect.any(String),
        'cat-moradia': expect.any(String),
        'cat-salario': expect.any(String),
        [GOALS_CATEGORY_ID]: expect.any(String),
      },
    })
  })

  it('copia do mês anterior, ou responde 404 se ele não tem orçamento', async () => {
    await budgetService.save('2030-01', [{ categoryId: 'cat-lazer', limit: 200 }])
    const copied = await budgetService.copyPrevious('2030-02')
    expect(copied.month).toBe('2030-02')
    expect(copied.items).toEqual([
      expect.objectContaining({
        category: expect.objectContaining({ id: 'cat-lazer' }),
        limit: 200,
      }),
    ])
    await expect(budgetService.copyPrevious('2031-06')).rejects.toMatchObject({ status: 404 })
  })
})

describe('billService', () => {
  const bill = {
    type: 'PAGAR',
    description: 'Academia',
    amount: 120,
    dueDate: '2026-01-31',
    categoryId: 'cat-saude',
    recurring: true,
  }

  it('valida campos e a categoria do tipo da conta', async () => {
    await expect(
      billService.create({ ...bill, amount: -1, categoryId: 'cat-salario' }),
    ).rejects.toMatchObject({
      status: 400,
      fields: { amount: expect.any(String), categoryId: expect.any(String) },
    })
  })

  it('pagar cria a transação, marca como paga e cria a do mês seguinte', async () => {
    const created = await billService.create(bill)
    const { transaction, nextBill } = await billService.pay(created.id, {
      paidAt: '2026-01-30',
      amount: 125,
    })

    expect(transaction).toMatchObject({
      type: 'SAIDA',
      amount: 125,
      date: '2026-01-30',
      categoryId: 'cat-saude',
    })
    const paid = (await billService.list()).find((b) => b.id === created.id)
    expect(paid).toMatchObject({
      paidAt: '2026-01-30',
      transactionId: transaction.id,
      status: 'PAGA',
    })
    expect(nextBill).toMatchObject({ dueDate: '2026-02-28', paidAt: null, recurring: true })
    // Mesmo formato da API: status e dias até o vencimento calculados
    expect(nextBill.daysUntilDue).toEqual(expect.any(Number))

    await expect(
      billService.pay(created.id, { paidAt: '2026-01-30', amount: 125 }),
    ).rejects.toMatchObject({
      status: 409,
    })
  })

  it('pagar de novo depois de excluir a transação reaproveita a conta do mês seguinte (#120)', async () => {
    const created = await billService.create(bill)
    const first = await billService.pay(created.id, { paidAt: '2026-01-30', amount: 125 })
    await transactionService.remove(first.transaction.id)

    const again = await billService.pay(created.id, { paidAt: '2026-01-31', amount: 125 })
    expect(again.nextBill.id).toBe(first.nextBill.id)
    const bills = (await billService.list()).filter((b) => b.description === bill.description)
    expect(bills).toHaveLength(2)
  })

  it('a receber cria uma Entrada; excluir a conta mantém a transação', async () => {
    const created = await billService.create({
      ...bill,
      type: 'RECEBER',
      categoryId: 'cat-freelance',
      recurring: false,
    })
    const { transaction, nextBill } = await billService.pay(created.id, {
      paidAt: '2026-02-01',
      amount: 120,
    })
    expect(transaction.type).toBe('ENTRADA')
    expect(nextBill).toBeNull()

    await billService.remove(created.id)
    await expect(transactionService.get(transaction.id)).resolves.toBeTruthy()
  })

  it('resumo: a pagar e a receber não pagas e o total vencido', async () => {
    const before = await billService.summary()
    const overdue = await billService.create({ ...bill, dueDate: '2020-01-10', recurring: false })
    await billService.create({
      ...bill,
      type: 'RECEBER',
      categoryId: 'cat-freelance',
      dueDate: '2099-01-10',
    })
    expect(await billService.summary()).toEqual({
      toPayPending: expect.closeTo(before.toPayPending + 120),
      toReceivePending: expect.closeTo(before.toReceivePending + 120),
      overdue: expect.closeTo(before.overdue + 120),
    })

    await billService.pay(overdue.id, { paidAt: '2020-01-10', amount: 120 })
    expect(await billService.summary()).toMatchObject({
      toPayPending: before.toPayPending,
      overdue: before.overdue,
    })
  })
})

describe('alertService', () => {
  it('guarda os alertas dispensados sem repetir', async () => {
    await alertService.dismiss('conta-vencida:bill-1:2026-11')
    await alertService.dismiss('conta-vencida:bill-1:2026-11')
    expect(loadDb().userData[DEMO_USER.id].dismissedAlerts).toEqual([
      'conta-vencida:bill-1:2026-11',
    ])
  })

  it('não traz os tipos de aviso desligados em Configurações', async () => {
    expect((await alertService.list()).some((a) => a.rule === 'meta-risco')).toBe(true)
    await settingsService.update({ goalReminders: false })
    const alerts = await alertService.list()
    expect(alerts.some((a) => a.rule === 'meta-risco')).toBe(false)
    expect(alerts.some((a) => a.rule.startsWith('conta-'))).toBe(true) // contas sempre avisam
  })
})

describe('settingsService', () => {
  it('começa com as preferências padrão e salva só o que mudou', async () => {
    expect(await settingsService.get()).toEqual(DEFAULT_SETTINGS)
    const saved = await settingsService.update({ hideBalances: true })
    expect(saved).toEqual({ ...DEFAULT_SETTINGS, hideBalances: true })
    expect(await settingsService.get()).toEqual(saved)
  })

  it('recusa preferência desconhecida ou valor que não é sim/não', async () => {
    await expect(settingsService.update({ tema: true })).rejects.toMatchObject({ status: 400 })
    await expect(settingsService.update({ animations: 'não' })).rejects.toMatchObject({
      status: 400,
    })
  })
})

describe('authService.updateProfile', () => {
  const profile = {
    name: 'Ana Lima',
    email: 'ana@finova.app',
    phone: '(51) 98888-7777',
    city: 'Porto Alegre',
  }

  it('salva nome, e-mail, telefone e cidade', async () => {
    const user = await authService.updateProfile(profile)
    expect(user).toMatchObject(profile)
    expect(await authService.me()).toMatchObject(profile)
  })

  it('valida os campos e não deixa usar o e-mail de outra conta', async () => {
    await expect(
      authService.updateProfile({ name: ' ', email: 'x', phone: '123' }),
    ).rejects.toMatchObject({
      status: 400,
      fields: { name: expect.any(String), email: expect.any(String), phone: expect.any(String) },
    })
    await authService.register({ name: 'Bruno', email: 'b@x.com', password: '12345678' })
    await expect(authService.updateProfile({ ...profile, email: 'B@x.com' })).rejects.toMatchObject(
      { status: 409 },
    )
  })
})
