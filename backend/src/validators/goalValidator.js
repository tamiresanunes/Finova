import { AppError } from '../lib/errors.js'
import { toMoney } from '../rules/money.js'
import { today } from '../rules/period.js'
import { MAX_AMOUNT, isValidDate } from './transactionValidator.js'

export const GOAL_FILTERS = ['active', 'completed', 'all']
const MAX_NAME = 60

const fail = (details, message = 'Verifique os campos destacados.') => {
  throw new AppError(400, 'VALIDATION_ERROR', message, details)
}

/**
 * RN14.1 e RN14.2: nome, valor alvo (> 0) e prazo obrigatórios. Ao criar, o prazo não pode
 * estar no passado, e o `initialAmount` opcional (que vira um aporte manual) vai de 0 ao alvo.
 * @param {object} body
 * @param {{ isNew: boolean }} options
 */
export function validateGoal(body = {}, { isNew }) {
  const details = []
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const targetAmount = toMoney(body.targetAmount)

  if (!name) details.push({ field: 'name', message: 'Informe o nome da meta.' })
  else if (name.length > MAX_NAME) {
    details.push({ field: 'name', message: `Use no máximo ${MAX_NAME} caracteres.` })
  }
  if (typeof body.targetAmount === 'boolean' || !(targetAmount > 0)) {
    details.push({ field: 'targetAmount', message: 'Informe um valor maior que zero.' })
  } else if (targetAmount > MAX_AMOUNT) {
    details.push({ field: 'targetAmount', message: 'Valor alto demais.' })
  }
  if (!isValidDate(body.deadline)) {
    details.push({ field: 'deadline', message: 'Informe o prazo.' })
  } else if (isNew && body.deadline < today()) {
    details.push({ field: 'deadline', message: 'O prazo não pode estar no passado.' })
  }

  const goal = { name, targetAmount, deadline: body.deadline }
  if (!isNew) {
    if (details.length > 0) fail(details)
    return goal
  }

  const hasInitial = body.initialAmount !== undefined && body.initialAmount !== null
  const initialAmount = hasInitial ? toMoney(body.initialAmount) : 0
  if (hasInitial && (typeof body.initialAmount === 'boolean' || !Number.isFinite(initialAmount))) {
    details.push({ field: 'initialAmount', message: 'Informe um valor numérico.' })
  } else if (initialAmount < 0) {
    details.push({ field: 'initialAmount', message: 'O valor inicial não pode ser negativo.' })
  } else if (targetAmount > 0 && initialAmount > targetAmount) {
    details.push({
      field: 'initialAmount',
      message: 'O valor já guardado não pode passar do valor alvo.',
    })
  }
  if (details.length > 0) fail(details)
  return { ...goal, initialAmount }
}

export const CONTRIBUTION_KINDS = ['APORTE', 'RESGATE']
export const CONTRIBUTION_SOURCES = ['MANUAL', 'TRANSACAO']

/**
 * RF28: aporte ou resgate, com valor > 0, data e origem (manual ou do saldo).
 * Se o resgate cabe no acumulado é conferido no serviço.
 * @returns {{ kind: string, amount: number, date: string, source: string }}
 */
export function validateContribution(body = {}) {
  const details = []
  const amount = toMoney(body.amount)
  if (!CONTRIBUTION_KINDS.includes(body.kind)) {
    details.push({ field: 'kind', message: 'Escolha aporte ou resgate.' })
  }
  if (typeof body.amount === 'boolean' || !(amount > 0)) {
    details.push({ field: 'amount', message: 'Informe um valor maior que zero.' })
  } else if (amount > MAX_AMOUNT) {
    details.push({ field: 'amount', message: 'Valor alto demais.' })
  }
  if (!isValidDate(body.date)) details.push({ field: 'date', message: 'Informe a data.' })
  if (!CONTRIBUTION_SOURCES.includes(body.source)) {
    details.push({ field: 'source', message: 'Escolha a origem.' })
  }
  if (details.length > 0) fail(details)
  return { kind: body.kind, amount, date: body.date, source: body.source }
}

/** `?status=active|completed|all` (padrão: all). Ativas = as que não estão concluídas (RN06.2). */
export function validateGoalFilter(query = {}) {
  const status = query.status === undefined || query.status === '' ? 'all' : query.status
  if (!GOAL_FILTERS.includes(status)) {
    fail([{ field: 'status', message: 'Use active, completed ou all.' }], 'Verifique os filtros.')
  }
  return { status }
}
