import { GOALS_CATEGORY_ID } from '../mocks/categories.js'
import { newId } from '../mocks/db.js'
import { today } from '../utils/date.js'
import { calcGoalAccumulated, describeGoal } from '../utils/finance/goals.js'
import { api } from './http.js'
import { assertValid, mockRequest, notFound, selectService, toMoney } from './request.js'
import { insertTransaction } from './transactionService.js'

/**
 * @typedef {{
 *   id: string, name: string, targetAmount: number, deadline: string, createdAt: string,
 *   accumulated: number, progressPercent: number, remaining: number,
 *   expectedProgressPercent: number, status: 'EM_DIA' | 'ATRASADA' | 'CONCLUIDA'
 * }} Goal  `accumulated` = soma dos aportes, com resgates negativos (RN28.1).
 *   Progresso, quanto falta e status vêm calculados (pela API ou por `describeGoal`).
 * @typedef {{
 *   id: string, goalId: string, amount: number, date: string,
 *   source: 'MANUAL' | 'TRANSACAO', transactionId: string | null
 * }} Contribution  `amount` negativo = resgate
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

const accumulatedOf = (data, goalId) =>
  calcGoalAccumulated(data.contributions.filter((contribution) => contribution.goalId === goalId))

/** A meta no formato da API, com acumulado, progresso, quanto falta e status. */
export const toGoal = (data, goal) => ({
  ...goal,
  ...describeGoal({ ...goal, accumulated: accumulatedOf(data, goal.id) }, today()),
})

function find(data, id) {
  const goal = data.goals.find((candidate) => candidate.id === id)
  if (!goal) throw notFound('Meta')
  return goal
}

/** RN14.1 e RN14.2. Ao criar, o prazo não pode estar no passado. */
function validate(input, { isNew }) {
  const name = input.name?.trim() ?? ''
  const targetAmount = toMoney(input.targetAmount)
  const fields = {}
  if (!name) fields.name = 'Informe o nome da meta.'
  if (!(targetAmount > 0)) fields.targetAmount = 'Informe um valor maior que zero.'
  if (!ISO_DATE.test(input.deadline ?? '')) fields.deadline = 'Informe o prazo.'
  else if (isNew && input.deadline < today()) fields.deadline = 'O prazo não pode estar no passado.'
  assertValid(fields)
  return { name, targetAmount, deadline: input.deadline }
}

/**
 * Registra um aporte (amount > 0) ou resgate (amount < 0). Com origem TRANSACAO,
 * cria a Saída/Entrada em "Metas/Reserva" (RN28.2 e RN28.3).
 */
function addContribution(data, goal, { amount, date, source }) {
  const transaction =
    source === 'TRANSACAO'
      ? insertTransaction(data, {
          type: amount > 0 ? 'SAIDA' : 'ENTRADA',
          amount: Math.abs(amount),
          description: `${amount > 0 ? 'Aporte' : 'Resgate'}: ${goal.name}`,
          date,
          categoryId: GOALS_CATEGORY_ID,
        })
      : null
  const contribution = {
    id: newId(),
    goalId: goal.id,
    amount,
    date,
    source,
    transactionId: transaction?.id ?? null,
  }
  data.contributions.push(contribution)
  return contribution
}

const mockGoalService = {
  /**
   * GET /goals — todas as metas, com o valor acumulado.
   * @returns {Promise<Goal[]>} ordenadas pelo prazo
   */
  list() {
    return mockRequest(({ data }) =>
      data.goals
        .map((goal) => toGoal(data, goal))
        .sort((a, b) => a.deadline.localeCompare(b.deadline)),
    )
  },

  /**
   * GET /goals/:id
   * @param {string} id
   * @returns {Promise<Goal>}
   */
  get(id) {
    return mockRequest(({ data }) => toGoal(data, find(data, id)))
  },

  /**
   * POST /goals — RF14. `initialAmount` opcional vira um aporte manual.
   * @param {{ name: string, targetAmount: number, deadline: string, initialAmount?: number }} input
   * @returns {Promise<Goal>}
   */
  create(input) {
    return mockRequest(({ data }) => {
      const goal = {
        id: newId(),
        ...validate(input, { isNew: true }),
        createdAt: new Date().toISOString(),
      }
      const initialAmount = toMoney(input.initialAmount ?? 0)
      if (initialAmount < 0)
        assertValid({ initialAmount: 'O valor inicial não pode ser negativo.' })
      if (initialAmount > goal.targetAmount)
        assertValid({ initialAmount: 'O valor já guardado não pode passar do valor alvo.' })
      data.goals.push(goal)
      if (initialAmount > 0)
        addContribution(data, goal, { amount: initialAmount, date: today(), source: 'MANUAL' })
      return toGoal(data, goal)
    })
  },

  /**
   * PUT /goals/:id
   * @param {string} id
   * @param {{ name: string, targetAmount: number, deadline: string }} input
   * @returns {Promise<Goal>}
   */
  update(id, input) {
    return mockRequest(({ data }) => {
      const goal = find(data, id)
      Object.assign(goal, validate(input, { isNew: false }))
      return toGoal(data, goal)
    })
  },

  /**
   * DELETE /goals/:id — apaga os aportes, mas as transações deles continuam (decisão 7).
   * @param {string} id
   * @returns {Promise<void>}
   */
  remove(id) {
    return mockRequest(({ data }) => {
      find(data, id)
      data.goals = data.goals.filter((goal) => goal.id !== id)
      data.contributions = data.contributions.filter((contribution) => contribution.goalId !== id)
    })
  },

  /**
   * GET /goals/:id/contributions — histórico, do mais recente para o mais antigo.
   * @param {string} goalId
   * @returns {Promise<Contribution[]>}
   */
  listContributions(goalId) {
    return mockRequest(({ data }) => {
      find(data, goalId)
      return data.contributions
        .filter((contribution) => contribution.goalId === goalId)
        .sort((a, b) => b.date.localeCompare(a.date))
    })
  },

  /**
   * POST /goals/:id/contributions — RF28.
   * @param {string} goalId
   * @param {{ kind: 'APORTE' | 'RESGATE', amount: number, date: string, source: 'MANUAL' | 'TRANSACAO' }} input
   * @returns {Promise<Contribution>} 400 se o resgate passar do valor acumulado
   */
  addContribution(goalId, input) {
    return mockRequest(({ data }) => {
      const goal = find(data, goalId)
      const amount = toMoney(input.amount)
      const fields = {}
      if (!['APORTE', 'RESGATE'].includes(input.kind)) fields.kind = 'Escolha aporte ou resgate.'
      if (!['MANUAL', 'TRANSACAO'].includes(input.source)) fields.source = 'Escolha a origem.'
      if (!(amount > 0)) fields.amount = 'Informe um valor maior que zero.'
      else if (input.kind === 'RESGATE' && amount > accumulatedOf(data, goalId)) {
        fields.amount = 'O resgate não pode passar do valor acumulado.'
      }
      if (!ISO_DATE.test(input.date ?? '')) fields.date = 'Informe a data.'
      assertValid(fields)

      return addContribution(data, goal, {
        amount: input.kind === 'RESGATE' ? -amount : amount,
        date: input.date,
        source: input.source,
      })
    })
  },

  /**
   * DELETE /goals/:id/contributions/:contributionId — exclui também a transação ligada.
   * @param {string} goalId
   * @param {string} contributionId
   * @returns {Promise<void>}
   */
  removeContribution(goalId, contributionId) {
    return mockRequest(({ data }) => {
      const contribution = data.contributions.find(
        (candidate) => candidate.id === contributionId && candidate.goalId === goalId,
      )
      if (!contribution) throw notFound('Aporte')
      data.contributions = data.contributions.filter((c) => c.id !== contributionId)
      data.transactions = data.transactions.filter((t) => t.id !== contribution.transactionId)
    })
  },
}

// API real (INT05): progresso e status calculados pelo servidor; o erro de resgate maior que o
// acumulado volta em `fields.amount`
const apiGoalService = {
  list: () => api.get('/goals'),
  get: (id) => api.get(`/goals/${id}`),
  create: (input) => api.post('/goals', input),
  update: (id, input) => api.put(`/goals/${id}`, input),
  remove: (id) => api.delete(`/goals/${id}`),
  listContributions: (goalId) => api.get(`/goals/${goalId}/contributions`),
  addContribution: (goalId, input) => api.post(`/goals/${goalId}/contributions`, input),
  removeContribution: (goalId, contributionId) =>
    api.delete(`/goals/${goalId}/contributions/${contributionId}`),
}

export const goalService = selectService(mockGoalService, apiGoalService)
