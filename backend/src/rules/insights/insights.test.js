import { describe, expect, it } from 'vitest'
import { generateInsights as frontendInsights } from '../../../../frontend/src/utils/finance/insights.js'
import { categoryVariationInsights, positiveInsights } from './categoryChange.js'
import { goalPaceInsights } from './goalPace.js'
import { generateInsights } from './index.js'
import {
  monthProjectionInsights,
  savingsRateInsights,
  topExpenseInsights,
} from './monthInsights.js'
import { recurringInsights } from './recurring.js'
import { buildContext } from './shared.js'

const NBSP = ' '
const categories = [
  { id: 'cat-salario', name: 'Salário', isSystem: false },
  { id: 'cat-alimentacao', name: 'Alimentação', isSystem: false },
  { id: 'cat-lazer', name: 'Lazer', isSystem: false },
  { id: 'cat-moradia', name: 'Moradia', isSystem: false },
  { id: 'cat-assinaturas', name: 'Assinaturas', isSystem: false },
  { id: 'cat-metas-reserva', name: 'Metas/Reserva', isSystem: true },
]
const tx = (type, amount, date, categoryId, description = 'Gasto') => ({
  type,
  amount,
  date,
  categoryId,
  description,
})
const ctx = (transactions, { month = '2026-11', today = '2026-12-10', goals = [] } = {}) =>
  buildContext({ transactions, categories, goals }, month, today)

// Três meses de histórico parecidos: 300 em Alimentação e 100 em Lazer por mês
const history = ['2026-08', '2026-09', '2026-10'].flatMap((m) => [
  tx('ENTRADA', 5000, `${m}-05`, 'cat-salario', 'Salário'),
  tx('SAIDA', 300, `${m}-10`, 'cat-alimentacao'),
  tx('SAIDA', 100, `${m}-12`, 'cat-lazer'),
])

describe('variação por categoria e reforço positivo (RN21.4, RN21.5)', () => {
  it('gastou bem mais → variação; bem menos → reforço positivo', () => {
    const data = ctx([
      ...history,
      tx('SAIDA', 450, '2026-11-10', 'cat-alimentacao'), // +50% e +150
      tx('SAIDA', 20, '2026-11-12', 'cat-lazer'), // −80% e −80
    ])
    expect(categoryVariationInsights(data)).toEqual([
      {
        type: 'variacao-categoria',
        title: 'Mais gasto em Alimentação',
        message: `Você gastou 50% a mais em Alimentação que sua média (R$${NBSP}450,00 contra R$${NBSP}300,00).`,
        impact: 150,
      },
    ])
    expect(positiveInsights(data)).toEqual([
      {
        type: 'reforco-positivo',
        title: 'Menos gasto em Lazer',
        message: `Você reduziu Lazer em 80% em relação a sua média. Economia de R$${NBSP}80,00.`,
        impact: 80,
      },
    ])
  })

  it('abaixo dos limites mínimos (15% e R$ 50) não aparece', () => {
    const data = ctx([
      ...history,
      tx('SAIDA', 340, '2026-11-10', 'cat-alimentacao'), // +13%: abaixo de 15%
      tx('SAIDA', 140, '2026-11-12', 'cat-lazer'), // +40%, mas só R$ 40
    ])
    expect([...categoryVariationInsights(data), ...positiveInsights(data)]).toEqual([])
  })

  it('com menos de 2 meses de histórico, não aparece', () => {
    const data = ctx([
      ...history.filter((t) => t.date.startsWith('2026-10')),
      tx('SAIDA', 900, '2026-11-10', 'cat-alimentacao'),
    ])
    expect(categoryVariationInsights(data)).toEqual([])
  })

  it('no mês atual, antes do 7º dia não aparece; depois, compara com a média proporcional', () => {
    const transactions = [...history, tx('SAIDA', 10, '2026-11-02', 'cat-alimentacao')]
    expect(positiveInsights(ctx(transactions, { today: '2026-11-06' }))).toEqual([])
    // Dia 15 de 30: espera-se 150 em Alimentação; gastou 10
    const [insight] = positiveInsights(ctx(transactions, { today: '2026-11-15' }))
    expect(insight.message).toContain('em relação a sua média para esta altura do mês')
    expect(insight.impact).toBe(140)
  })
})

describe('maior gasto, taxa de poupança e projeção', () => {
  const november = [
    tx('ENTRADA', 5000, '2026-11-05', 'cat-salario'),
    tx('SAIDA', 1800, '2026-11-10', 'cat-moradia'),
    tx('SAIDA', 300, '2026-11-11', 'cat-alimentacao'),
    tx('SAIDA', 100, '2026-11-12', 'cat-lazer'),
    tx('SAIDA', 50, '2026-11-13', 'cat-alimentacao'),
    tx('SAIDA', 50, '2026-11-14', 'cat-assinaturas'),
  ]

  it('maior gasto só com 5 despesas ou mais no mês', () => {
    expect(topExpenseInsights(ctx(november))[0]).toMatchObject({
      type: 'maior-gasto',
      title: 'Moradia é o maior gasto',
      impact: 1800,
    })
    expect(topExpenseInsights(ctx(november.slice(0, 5)))).toEqual([]) // 4 despesas
  })

  it('taxa de poupança só com receita no mês; gastos acima da renda quando negativa', () => {
    expect(savingsRateInsights(ctx(november))[0]).toMatchObject({
      title: 'Taxa de poupança',
      message: 'Você guardou 54% da sua renda neste mês.', // sem receita no mês anterior
      impact: 2700,
    })
    expect(savingsRateInsights(ctx(november.slice(1)))).toEqual([]) // sem receita
    const negative = [
      tx('ENTRADA', 100, '2026-11-01', 'cat-salario'),
      tx('SAIDA', 150, '2026-11-02', 'cat-lazer'),
    ]
    expect(savingsRateInsights(ctx(negative))[0]).toMatchObject({
      title: 'Gastos acima da renda',
      message: 'Você gastou 50% a mais do que ganhou neste mês.',
    })
  })

  it('projeção só no mês atual, a partir do 7º dia e com despesa', () => {
    const current = [tx('SAIDA', 700, '2026-12-03', 'cat-lazer')]
    expect(
      monthProjectionInsights(ctx(current, { month: '2026-12', today: '2026-12-07' })),
    ).toEqual([
      {
        type: 'projecao-mes',
        title: 'Projeção do mês',
        message: `No ritmo atual, você gastará R$${NBSP}3.100,00 até o fim do mês (já foram R$${NBSP}700,00).`,
        impact: 2400,
      },
    ])
    expect(
      monthProjectionInsights(ctx(current, { month: '2026-12', today: '2026-12-06' })),
    ).toEqual([])
    expect(
      monthProjectionInsights(ctx(current, { month: '2026-11', today: '2026-12-07' })),
    ).toEqual([])
    expect(monthProjectionInsights(ctx([], { month: '2026-12', today: '2026-12-20' }))).toEqual([])
  })
})

describe('ritmo das metas e gastos que se repetem', () => {
  const goal = (overrides) => ({
    id: 'g',
    name: 'Viagem',
    targetAmount: 9000,
    accumulated: 800,
    createdAt: '2026-07-01',
    deadline: '2027-03-01',
    ...overrides,
  })

  it('meta ativa com prazo pela frente: quanto guardar por mês até o prazo', () => {
    expect(goalPaceInsights(ctx([], { goals: [goal()] }))).toEqual([
      {
        type: 'ritmo-meta',
        title: 'Ritmo da meta "Viagem"',
        message: `Para cumprir a meta no prazo, guarde R$${NBSP}2.733,00 por mês nos próximos 3 meses.`,
        impact: 8200 / 3,
      },
    ])
  })

  it('não aparece para meta concluída ou com o prazo vencido', () => {
    const goals = [goal({ accumulated: 9000 }), goal({ deadline: '2026-12-10' })]
    expect(goalPaceInsights(ctx([], { goals }))).toEqual([])
  })

  it('mesma descrição nos 3 últimos meses (sem diferenciar maiúsculas e acentos)', () => {
    const transactions = [
      tx('SAIDA', 55.9, '2026-09-06', 'cat-assinaturas', 'Netflix'),
      tx('SAIDA', 55.9, '2026-10-06', 'cat-assinaturas', 'NETFLIX'),
      tx('SAIDA', 55.9, '2026-11-06', 'cat-assinaturas', 'netflix'),
      tx('SAIDA', 30, '2026-10-06', 'cat-lazer', 'Cinema'), // só em 2 meses
      tx('SAIDA', 30, '2026-11-06', 'cat-lazer', 'Cinema'),
    ]
    expect(recurringInsights(ctx(transactions))).toEqual([
      {
        type: 'gasto-recorrente',
        title: 'Netflix todo mês',
        message: `Netflix aparece todo mês: cerca de R$${NBSP}56,00 por mês.`,
        impact: 55.9,
      },
    ])
  })
})

describe('generateInsights', () => {
  const scenario = {
    categories,
    goals: [
      {
        id: 'g',
        name: 'Reserva',
        targetAmount: 15000,
        accumulated: 6400,
        createdAt: '2026-07-01',
        deadline: '2027-08-01',
      },
    ],
    transactions: [
      ...history,
      ...['2026-09', '2026-10', '2026-11', '2026-12'].map((m) =>
        tx('SAIDA', 21.9, `${m}-06`, 'cat-assinaturas', 'Spotify'),
      ),
      tx('ENTRADA', 5000, '2026-11-05', 'cat-salario', 'Salário'),
      tx('SAIDA', 1800, '2026-11-10', 'cat-moradia', 'Aluguel'),
      tx('SAIDA', 520, '2026-11-11', 'cat-alimentacao'),
      tx('SAIDA', 10, '2026-11-12', 'cat-lazer'),
      tx('SAIDA', 600, '2026-11-13', 'cat-metas-reserva', 'Aporte: Reserva'), // fica fora
      tx('ENTRADA', 5000, '2026-12-05', 'cat-salario', 'Salário'),
      tx('SAIDA', 960, '2026-12-02', 'cat-alimentacao', 'Compra no atacado'),
      tx('SAIDA', 62, '2026-12-08', 'cat-lazer', 'Cinema'),
    ],
  }

  it('do maior impacto para o menor, no máximo 5 (ou o limite pedido)', () => {
    const insights = generateInsights(scenario, '2026-11', '2026-12-10')
    expect(insights).toHaveLength(5)
    expect(insights.every((item, i) => i === 0 || insights[i - 1].impact >= item.impact)).toBe(true)
    expect(generateInsights(scenario, '2026-11', '2026-12-10', 2)).toEqual(insights.slice(0, 2))
  })

  it('sem dados suficientes, nenhum insight', () => {
    expect(
      generateInsights({ categories, goals: [], transactions: [] }, '2026-11', '2026-12-10'),
    ).toEqual([])
  })

  it('mesmo resultado que a função do frontend (FE26) para os mesmos dados', () => {
    const cases = [
      ['2026-11', '2026-12-10'], // mês fechado
      ['2026-12', '2026-12-10'], // mês atual, com projeção e média proporcional
      ['2026-12', '2026-12-04'], // mês atual antes do 7º dia
    ]
    for (const [month, today] of cases) {
      const fromFrontend = frontendInsights(
        {
          ...scenario,
          goals: scenario.goals.map((g) => ({ ...g, createdAt: `${g.createdAt}T12:00:00.000Z` })),
        },
        month,
        today,
      )
      expect(generateInsights(scenario, month, today)).toEqual(fromFrontend)
    }
  })
})
