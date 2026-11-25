import { describe, expect, it } from 'vitest'
import { monthOf } from '../utils/date.js'
import { DEFAULT_CATEGORIES, GOALS_CATEGORY_ID, SYSTEM_CATEGORIES } from './categories.js'
import { DEMO_USER, createSeed } from './seed.js'

const NOW = new Date(2026, 10, 25) // 25/11/2026
const data = createSeed(NOW).userData[DEMO_USER.id]

describe('categorias padrão', () => {
  it('têm as receitas, despesas e a categoria do sistema pedidas', () => {
    const names = (type) => DEFAULT_CATEGORIES.filter((c) => c.type === type).map((c) => c.name)
    expect(names('ENTRADA')).toEqual(['Salário', 'Freelance', 'Vendas', 'Outras receitas'])
    expect(names('SAIDA')).toEqual([
      'Moradia',
      'Alimentação',
      'Transporte',
      'Saúde',
      'Educação',
      'Lazer',
      'Assinaturas',
      'Impostos',
      'Outras despesas',
    ])
    expect(SYSTEM_CATEGORIES).toEqual([
      expect.objectContaining({ name: 'Metas/Reserva', isSystem: true }),
    ])
  })
})

describe('dados iniciais', () => {
  it('têm 6 meses de transações, sem datas no futuro', () => {
    const months = new Set(data.transactions.map((t) => monthOf(t.date)))
    expect([...months].sort()).toEqual([
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
    ])
    expect(data.transactions.every((t) => t.date <= '2026-11-25')).toBe(true)
    expect(new Set(data.transactions.map((t) => t.type))).toEqual(new Set(['ENTRADA', 'SAIDA']))
  })

  it('têm 3 metas com aportes, e as transações dos aportes existem', () => {
    expect(data.goals).toHaveLength(3)
    for (const goal of data.goals) {
      expect(data.contributions.some((c) => c.goalId === goal.id)).toBe(true)
    }
    for (const { transactionId } of data.contributions.filter((c) => c.source === 'TRANSACAO')) {
      const transaction = data.transactions.find((t) => t.id === transactionId)
      expect(transaction.categoryId).toBe(GOALS_CATEGORY_ID)
    }
  })

  it('têm orçamento só no mês atual', () => {
    expect(data.budgets.length).toBeGreaterThan(0)
    expect(data.budgets.every((b) => b.month === '2026-11')).toBe(true)
  })

  it('têm contas a pagar e a receber: vencida, a vencer, recorrente e paga', () => {
    const { bills } = data
    expect(bills.some((b) => b.type === 'PAGAR')).toBe(true)
    expect(bills.some((b) => b.type === 'RECEBER')).toBe(true)
    expect(bills.some((b) => !b.paidAt && b.dueDate < '2026-11-25')).toBe(true)
    expect(bills.some((b) => !b.paidAt && b.dueDate > '2026-11-25')).toBe(true)
    expect(bills.some((b) => b.recurring)).toBe(true)

    const paid = bills.filter((b) => b.paidAt)
    expect(paid.length).toBeGreaterThan(0)
    for (const bill of paid) {
      expect(data.transactions.some((t) => t.id === bill.transactionId)).toBe(true)
    }
  })

  it('no começo do mês, o aluguel ainda está pendente', () => {
    const early = createSeed(new Date(2026, 10, 3)).userData[DEMO_USER.id]
    const rent = early.bills.filter((b) => b.description === 'Aluguel')
    expect(rent).toEqual([expect.objectContaining({ dueDate: '2026-11-10', paidAt: null })])
  })
})
