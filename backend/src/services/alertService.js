import { prisma } from '../lib/prisma.js'
import { generateAlerts } from '../rules/alerts/index.js'
import { AVERAGE_MONTHS } from '../rules/alerts/shared.js'
import { sumMoney, toNumber } from '../rules/money.js'
import { addMonthsToDate, monthOf, monthRange, today } from '../rules/period.js'
import { accumulatedByGoal } from './goalService.js'
import { toDateOnly } from './transactionService.js'

const iso = (date) => (date ? date.toISOString().slice(0, 10) : null)

// Configurações do usuário que desligam tipos de aviso (como no frontend). Contas vencendo e
// saldo negativo sempre aparecem.
const MUTED_BY_SETTING = {
  spendingAlerts: ['orcamento-estourado', 'orcamento-perto', 'mes-vermelho', 'gasto-fora-padrao'],
  goalReminders: ['meta-risco'],
}

/** Tudo o que as regras precisam, no formato delas (valores em número, datas "AAAA-MM-DD"). */
async function loadAlertData(userId, currentDay) {
  const month = monthOf(currentDay)
  // As regras olham o mês atual e, no gasto fora do padrão, os 3 meses anteriores
  const from = toDateOnly(addMonthsToDate(`${month}-01`, -AVERAGE_MONTHS))
  const to = monthRange(month).to

  const [transactions, totals, categories, budgets, bills, goals] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId, date: { gte: from, lte: to } },
      select: {
        id: true,
        type: true,
        amount: true,
        description: true,
        date: true,
        categoryId: true,
      },
    }),
    prisma.transaction.groupBy({ by: ['type'], where: { userId }, _sum: { amount: true } }),
    prisma.category.findMany({
      where: { OR: [{ userId: null }, { userId }] },
      select: { id: true, name: true, isSystem: true },
    }),
    prisma.budget.findMany({
      where: { userId, month },
      select: { categoryId: true, limit: true, month: true },
    }),
    prisma.bill.findMany({
      where: { userId },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.goal.findMany({
      where: { userId },
      orderBy: [{ deadline: 'asc' }, { createdAt: 'asc' }],
    }),
  ])
  const accumulated = await accumulatedByGoal(goals.map((g) => g.id))
  const totalOf = (type) => toNumber(totals.find((t) => t.type === type)?._sum.amount)

  return {
    balance: sumMoney([totalOf('ENTRADA'), -totalOf('SAIDA')]),
    transactions: transactions.map((t) => ({
      ...t,
      amount: toNumber(t.amount),
      date: iso(t.date),
    })),
    categories,
    budgets: budgets.map((b) => ({ ...b, limit: toNumber(b.limit) })),
    bills: bills.map((b) => ({
      id: b.id,
      type: b.type,
      description: b.description,
      amount: toNumber(b.amount),
      dueDate: iso(b.dueDate),
      paidAt: iso(b.paidAt),
    })),
    goals: goals.map((g) => ({
      id: g.id,
      name: g.name,
      targetAmount: toNumber(g.targetAmount),
      deadline: iso(g.deadline),
      createdAt: iso(g.createdAt),
      accumulated: accumulated.get(g.id) ?? 0,
    })),
  }
}

/**
 * GET /alerts — RF07: alertas ativos, calculados na hora (somem sozinhos quando a condição
 * deixa de existir), com os críticos primeiro, sem os dispensados e sem os tipos desligados
 * nas Configurações.
 */
export async function listAlerts(userId) {
  const currentDay = today()
  const [data, dismissed, user] = await Promise.all([
    loadAlertData(userId, currentDay),
    prisma.dismissedAlert.findMany({ where: { userId }, select: { alertKey: true } }),
    prisma.user.findUnique({ where: { id: userId }, select: { settings: true } }),
  ])
  const dismissedKeys = new Set(dismissed.map((d) => d.alertKey))
  const settings = user?.settings ?? {}
  const muted = new Set(
    Object.entries(MUTED_BY_SETTING).flatMap(([setting, rules]) =>
      settings[setting] === false ? rules : [],
    ),
  )
  return generateAlerts(data, currentDay).filter(
    (alert) => !dismissedKeys.has(alert.key) && !muted.has(alert.rule),
  )
}

/**
 * POST /alerts/:key/dismiss — RN07.5: o alerta não volta enquanto a chave for a mesma.
 * Como a chave inclui o mês, no mês seguinte ele pode voltar. Dispensar de novo não dá erro.
 */
export async function dismissAlert(userId, alertKey) {
  await prisma.dismissedAlert.upsert({
    where: { userId_alertKey: { userId, alertKey } },
    create: { userId, alertKey },
    update: {},
  })
}
