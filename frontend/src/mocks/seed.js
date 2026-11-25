import { addDays, addMonths, monthOf, toISODate } from '../utils/date.js'
import { DEFAULT_CATEGORIES, GOALS_CATEGORY_ID } from './categories.js'

/** Usuário de demonstração (dados fictícios). */
export const DEMO_USER = {
  id: 'user-demo',
  name: 'Ana Souza',
  email: 'demo@finova.app',
  password: 'finova123',
}

export const emptyUserData = () => ({
  categories: [],
  transactions: [],
  goals: [],
  contributions: [],
  budgets: [],
  bills: [],
  dismissedAlerts: [],
})

// Lançamentos de cada mês: [dia, categoria, descrição, valor no mês i].
// i vai de 0 (5 meses atrás) a 5 (mês atual); valor null = não acontece naquele mês.
const MONTHLY = [
  [5, 'cat-salario', 'Salário', () => 6200],
  [18, 'cat-freelance', 'Projeto freelance', (i) => (i % 2 ? 850 + i * 120 : null)],
  [22, 'cat-vendas', 'Venda de bicicleta', (i) => (i === 2 ? 450 : null)],
  [10, 'cat-moradia', 'Aluguel', () => 1800],
  [15, 'cat-moradia', 'Conta de luz', (i) => (i < 5 ? 160 + i * 7 : null)],
  [20, 'cat-moradia', 'Internet', (i) => (i < 5 ? 99.9 : null)],
  [2, 'cat-alimentacao', 'Compra no atacado', (i) => (i === 5 ? 960 : null)],
  [3, 'cat-alimentacao', 'Supermercado', (i) => 420 + i * 15],
  [12, 'cat-alimentacao', 'Restaurante', (i) => 95 + i * 8],
  [17, 'cat-alimentacao', 'Supermercado', (i) => 380 - i * 10],
  [24, 'cat-alimentacao', 'Padaria', () => 48],
  [8, 'cat-transporte', 'Combustível', (i) => 230 + (i % 3) * 25],
  [21, 'cat-transporte', 'Aplicativo de transporte', (i) => 64 + i * 4],
  [14, 'cat-saude', 'Farmácia', (i) => 85 + (i % 2) * 40],
  [26, 'cat-saude', 'Consulta médica', (i) => (i === 3 ? 280 : null)],
  [7, 'cat-educacao', 'Curso online', () => 189],
  [19, 'cat-lazer', 'Cinema', () => 62],
  [27, 'cat-lazer', 'Show', (i) => (i % 2 ? null : 180)],
  [6, 'cat-assinaturas', 'Netflix', () => 55.9],
  [6, 'cat-assinaturas', 'Spotify', () => 21.9],
  [16, 'cat-impostos', 'IPVA', (i) => (i === 1 ? 1250 : null)],
  [11, 'cat-outras-despesas', 'Presente de aniversário', (i) => (i === 4 ? 150 : null)],
]

const BUDGET_LIMITS = [
  ['cat-moradia', 2200],
  ['cat-alimentacao', 1500],
  ['cat-transporte', 400],
  ['cat-saude', 250],
  ['cat-lazer', 300],
  ['cat-assinaturas', 80],
]

const typeOf = (categoryId) => DEFAULT_CATEGORIES.find(({ id }) => id === categoryId).type

/**
 * Monta os dados iniciais em relação à data `now`: 6 meses de transações, 3 metas com aportes,
 * o orçamento do mês atual e contas a pagar e a receber (vencida, a vencer, recorrente e paga).
 */
export function createSeed(now = new Date()) {
  const today = toISODate(now)
  const month = monthOf(today)
  const firstDay = `${month}-01`
  const dayIn = (monthOffset, day) => addDays(addMonths(firstDay, monthOffset), day - 1)

  const data = emptyUserData()
  const counters = {}
  const nextId = (prefix) => `${prefix}-${(counters[prefix] = (counters[prefix] ?? 0) + 1)}`

  function addTransaction(date, categoryId, description, amount, type = typeOf(categoryId)) {
    if (date > today) return null
    const timestamp = `${date}T12:00:00.000Z`
    const transaction = {
      id: nextId('tx'),
      type,
      amount,
      description,
      date,
      categoryId,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    data.transactions.push(transaction)
    return transaction
  }

  for (let i = 0; i < 6; i++) {
    for (const [day, categoryId, description, valueIn] of MONTHLY) {
      const amount = valueIn(i)
      if (amount) addTransaction(dayIn(i - 5, day), categoryId, description, amount)
    }
  }

  // ---------- Metas: uma em dia, uma atrasada e uma concluída ----------
  function addGoal(name, targetAmount, deadlineInMonths, createdMonthOffset) {
    const goal = {
      id: nextId('goal'),
      name,
      targetAmount,
      deadline: addMonths(today, deadlineInMonths),
      createdAt: `${dayIn(createdMonthOffset, 1)}T12:00:00.000Z`,
    }
    data.goals.push(goal)
    return goal
  }

  function contribute(goal, date, amount, source) {
    if (date > today) return
    const transaction =
      source === 'TRANSACAO'
        ? addTransaction(
            date,
            GOALS_CATEGORY_ID,
            `${amount > 0 ? 'Aporte' : 'Resgate'}: ${goal.name}`,
            Math.abs(amount),
            amount > 0 ? 'SAIDA' : 'ENTRADA',
          )
        : null
    data.contributions.push({
      id: nextId('contribution'),
      goalId: goal.id,
      amount,
      date,
      source,
      transactionId: transaction?.id ?? null,
    })
  }

  const reserve = addGoal('Reserva de emergência', 15000, 8, -5)
  contribute(reserve, dayIn(-5, 1), 4000, 'MANUAL')
  for (let offset = -4; offset <= 0; offset++)
    contribute(reserve, dayIn(offset, 6), 600, 'TRANSACAO')

  const trip = addGoal('Viagem de férias', 9000, 3, -5)
  contribute(trip, dayIn(-4, 15), 500, 'MANUAL')
  contribute(trip, dayIn(-2, 15), 500, 'MANUAL')
  contribute(trip, dayIn(-1, 20), -200, 'TRANSACAO')

  const course = addGoal('Curso de inglês', 2400, 1, -4)
  for (let offset = -3; offset <= -1; offset++)
    contribute(course, dayIn(offset, 8), 800, 'TRANSACAO')

  // ---------- Orçamento do mês atual ----------
  for (const [categoryId, limit] of BUDGET_LIMITS) {
    data.budgets.push({ id: nextId('budget'), categoryId, month, limit })
  }

  // ---------- Contas a pagar e a receber ----------
  const addBill = (bill) =>
    data.bills.push({
      id: nextId('bill'),
      recurring: false,
      paidAt: null,
      transactionId: null,
      ...bill,
    })
  const rentBill = {
    type: 'PAGAR',
    categoryId: 'cat-moradia',
    description: 'Aluguel',
    amount: 1800,
    recurring: true,
  }
  const rentPaid = data.transactions.find(
    (t) => t.description === 'Aluguel' && monthOf(t.date) === month,
  )

  if (rentPaid) {
    addBill({
      ...rentBill,
      dueDate: rentPaid.date,
      paidAt: rentPaid.date,
      transactionId: rentPaid.id,
    })
    addBill({ ...rentBill, dueDate: dayIn(1, 10) })
  } else {
    addBill({ ...rentBill, dueDate: dayIn(0, 10) })
  }

  addBill({
    type: 'PAGAR',
    categoryId: 'cat-moradia',
    description: 'Conta de luz',
    amount: 187.4,
    dueDate: addDays(today, -3),
  })
  addBill({
    type: 'PAGAR',
    categoryId: 'cat-moradia',
    description: 'Internet',
    amount: 99.9,
    dueDate: addDays(today, 2),
    recurring: true,
  })
  addBill({
    type: 'RECEBER',
    categoryId: 'cat-freelance',
    description: 'Projeto freelance – cliente Aurora',
    amount: 1200,
    dueDate: addDays(today, 7),
  })

  const bikeSale = data.transactions.find((t) => t.description === 'Venda de bicicleta')
  addBill({
    type: 'RECEBER',
    categoryId: 'cat-vendas',
    description: 'Venda de bicicleta',
    amount: 450,
    dueDate: bikeSale.date,
    paidAt: bikeSale.date,
    transactionId: bikeSale.id,
  })

  return {
    users: [{ ...DEMO_USER, createdAt: `${dayIn(-5, 1)}T12:00:00.000Z` }],
    userData: { [DEMO_USER.id]: data },
  }
}
