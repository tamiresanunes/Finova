import { addDays, addMonths, diffDays, monthOf } from '../date.js'
import { formatCurrency, formatPercent } from '../format.js'
import { BILL_STATUS, calcBillStatus } from './bills.js'
import { BUDGET_STATUS, calcBudgetUsage } from './budget.js'
import { GOAL_STATUS, calcGoalExpectedProgress, calcGoalProgress, calcGoalStatus } from './goals.js'
import { sumMoney } from './money.js'
import { calcBalance, calcMonthTotals } from './transactions.js'

/**
 * @typedef {{
 *   key: string, rule: string, severity: 'CRITICO' | 'ATENCAO',
 *   title: string, message: string, link: string
 * }} Alert  `key` = regra + item + mês, para o alerta dispensado não voltar no mesmo mês (RN07.5)
 */

export const SEVERITY = { CRITICAL: 'CRITICO', WARNING: 'ATENCAO' }

const BILL_DUE_SOON_DAYS = 3
const GOAL_RISK_DAYS = 30
const UNUSUAL_FACTOR = 2
const AVERAGE_MONTHS = 3

const LINKS = {
  budget: '/orcamento',
  bills: '/contas',
  goals: '/metas',
  transactions: '/transacoes',
}

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`

/**
 * RN07.1 a RN07.4: alertas gerados a partir dos dados, com os críticos primeiro.
 * Função pura: não altera os dados recebidos.
 *
 * @param {{
 *   transactions: object[], categories: object[], budgets: object[],
 *   bills: object[], goals: object[],
 * }} data `budgets` são os limites do mês atual
 * @param {string} today "AAAA-MM-DD"
 * @returns {Alert[]}
 */
export function generateAlerts({ transactions, categories, budgets, bills, goals }, today) {
  const month = monthOf(today)
  const categoryName = new Map(categories.map((c) => [c.id, c.name]))
  const alerts = []
  const add = (rule, itemId, severity, title, message, link) =>
    alerts.push({ key: `${rule}:${itemId}:${month}`, rule, severity, title, message, link })

  // 1 e 2. Orçamento estourado (> 100%) ou perto do limite (80% a 100%)
  for (const item of calcBudgetUsage(budgets, transactions, categories, month).items) {
    const name = categoryName.get(item.categoryId) ?? 'Categoria'
    if (item.status === BUDGET_STATUS.OVER) {
      add(
        'orcamento-estourado',
        item.categoryId,
        SEVERITY.CRITICAL,
        `Orçamento de ${name} estourado`,
        `Você gastou ${formatCurrency(item.spent)} de ${formatCurrency(item.limit)} (${formatPercent(item.percent)}).`,
        LINKS.budget,
      )
    } else if (item.status === BUDGET_STATUS.NEAR) {
      add(
        'orcamento-perto',
        item.categoryId,
        SEVERITY.WARNING,
        `Orçamento de ${name} perto do limite`,
        `Já foram ${formatPercent(item.percent)} do limite de ${formatCurrency(item.limit)}.`,
        LINKS.budget,
      )
    }
  }

  // 3 e 4. Conta vencida ou vencendo em até 3 dias
  for (const bill of bills) {
    const status = calcBillStatus(bill, today)
    const days = diffDays(today, bill.dueDate)
    const verb = bill.type === 'PAGAR' ? 'pagar' : 'receber'
    if (status === BILL_STATUS.OVERDUE) {
      add(
        'conta-vencida',
        bill.id,
        SEVERITY.CRITICAL,
        `Conta vencida: ${bill.description}`,
        `${formatCurrency(bill.amount)} a ${verb}, vencida há ${plural(-days, 'dia', 'dias')}.`,
        LINKS.bills,
      )
    } else if (status === BILL_STATUS.PENDING && days <= BILL_DUE_SOON_DAYS) {
      add(
        'conta-vencendo',
        bill.id,
        SEVERITY.WARNING,
        `${bill.description} vence ${days === 0 ? 'hoje' : `em ${plural(days, 'dia', 'dias')}`}`,
        `${formatCurrency(bill.amount)} a ${verb}.`,
        LINKS.bills,
      )
    }
  }

  // 5. Saldo vai ficar negativo: saldo atual − contas a pagar pendentes do mês < 0
  const balance = calcBalance(transactions)
  const toPay = sumMoney(
    bills
      .filter((b) => b.type === 'PAGAR' && !b.paidAt && monthOf(b.dueDate) === month)
      .map((b) => b.amount),
  )
  if (toPay > 0 && balance - toPay < 0) {
    add(
      'saldo-negativo',
      'saldo',
      SEVERITY.CRITICAL,
      'Seu saldo vai ficar negativo',
      `As contas a pagar deste mês somam ${formatCurrency(toPay)}, mais que o saldo de ${formatCurrency(balance)}.`,
      LINKS.bills,
    )
  }

  // 6. Mês no vermelho: despesas do mês > receitas do mês
  const totals = calcMonthTotals(transactions, month)
  if (totals.expense > totals.income) {
    add(
      'mes-vermelho',
      'mes',
      SEVERITY.WARNING,
      'Mês no vermelho',
      `As despesas (${formatCurrency(totals.expense)}) passaram das receitas (${formatCurrency(totals.income)}).`,
      LINKS.transactions,
    )
  }

  // 7. Meta em risco: atrasada, ou prazo em até 30 dias com progresso abaixo do esperado
  for (const goal of goals) {
    const status = calcGoalStatus(goal, today)
    if (status === GOAL_STATUS.COMPLETED) continue
    const progress = calcGoalProgress(goal.accumulated, goal.targetAmount)
    const closeToDeadline = diffDays(today, goal.deadline) <= GOAL_RISK_DAYS
    const behind = progress < calcGoalExpectedProgress(goal, today)
    if (status === GOAL_STATUS.LATE || (closeToDeadline && behind)) {
      add(
        'meta-risco',
        goal.id,
        SEVERITY.WARNING,
        `Meta "${goal.name}" em risco`,
        today > goal.deadline
          ? `O prazo passou com ${formatPercent(progress)} guardado.`
          : `Está com ${formatPercent(progress)} guardado; considere aumentar os aportes.`,
        LINKS.goals,
      )
    }
  }

  // 8. Gasto fora do padrão: despesa do mês > 2× a média da categoria nos 3 meses anteriores
  const firstDay = `${month}-01`
  const averageStart = addMonths(firstDay, -AVERAGE_MONTHS)
  const previousDay = addDays(firstDay, -1)
  const systemIds = new Set(categories.filter((c) => c.isSystem).map((c) => c.id))
  const expenses = transactions.filter((t) => t.type === 'SAIDA' && !systemIds.has(t.categoryId))
  for (const t of expenses.filter((e) => monthOf(e.date) === month)) {
    const history = expenses.filter(
      (e) => e.categoryId === t.categoryId && e.date >= averageStart && e.date <= previousDay,
    )
    if (history.length === 0) continue
    const average = history.reduce((sum, e) => sum + e.amount, 0) / history.length
    if (t.amount > UNUSUAL_FACTOR * average) {
      add(
        'gasto-fora-padrao',
        t.id,
        SEVERITY.WARNING,
        `Gasto alto em ${categoryName.get(t.categoryId) ?? 'uma categoria'}`,
        `"${t.description}" (${formatCurrency(t.amount)}) é mais que o dobro da sua média de ${formatCurrency(average)}.`,
        LINKS.transactions,
      )
    }
  }

  // RN07.3: críticos primeiro (a ordem das regras se mantém dentro de cada nível)
  return [
    ...alerts.filter((a) => a.severity === SEVERITY.CRITICAL),
    ...alerts.filter((a) => a.severity === SEVERITY.WARNING),
  ]
}
