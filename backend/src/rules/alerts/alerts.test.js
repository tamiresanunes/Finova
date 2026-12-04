import { describe, expect, it } from 'vitest'
import { generateAlerts as frontendAlerts } from '../../../../frontend/src/utils/finance/alerts.js'
import { negativeBalanceAlerts, redMonthAlerts } from './balanceAlerts.js'
import { billDueSoonAlerts, billOverdueAlerts } from './billAlerts.js'
import { budgetNearAlerts, budgetOverAlerts } from './budgetAlerts.js'
import { goalRiskAlerts } from './goalAlerts.js'
import { generateAlerts } from './index.js'
import { unusualSpendingAlerts } from './unusualSpendingAlerts.js'

const TODAY = '2026-12-10'
const MONTH = '2026-12'
const categories = [
  { id: 'cat-salario', name: 'Salário', type: 'ENTRADA', isSystem: false },
  { id: 'cat-alimentacao', name: 'Alimentação', type: 'SAIDA', isSystem: false },
  { id: 'cat-lazer', name: 'Lazer', type: 'SAIDA', isSystem: false },
  { id: 'cat-moradia', name: 'Moradia', type: 'SAIDA', isSystem: false },
  { id: 'cat-metas-reserva', name: 'Metas/Reserva', type: null, isSystem: true },
]
let nextId = 1
const tx = (type, amount, date, categoryId, description = 'Gasto') => ({
  id: `tx-${nextId++}`,
  type,
  amount,
  date,
  categoryId,
  description,
})
const base = { transactions: [], categories, budgets: [], bills: [], goals: [] }
const context = (data) => ({
  ...base,
  ...data,
  today: TODAY,
  month: MONTH,
  balance: data.balance ?? 0,
})
const NBSP = ' ' // o Intl põe um espaço não separável depois de "R$"

describe('regra 1 e 2: orçamento', () => {
  const budgets = [{ categoryId: 'cat-alimentacao', limit: 1000, month: MONTH }]

  it('estourado (> 100%) → crítico; perto (80% a 100%) → atenção', () => {
    const over = context({
      budgets,
      transactions: [tx('SAIDA', 1000.01, '2026-12-05', 'cat-alimentacao')],
    })
    expect(budgetOverAlerts(over)).toEqual([
      {
        key: 'orcamento-estourado:cat-alimentacao:2026-12',
        rule: 'orcamento-estourado',
        severity: 'CRITICO',
        title: 'Orçamento de Alimentação estourado',
        message: `Você gastou R$${NBSP}1.000,01 de R$${NBSP}1.000,00 (100%).`,
        link: '/orcamento',
      },
    ])
    expect(budgetNearAlerts(over)).toEqual([])

    const near = context({
      budgets,
      transactions: [tx('SAIDA', 800, '2026-12-05', 'cat-alimentacao')],
    })
    expect(budgetNearAlerts(near)[0]).toMatchObject({
      rule: 'orcamento-perto',
      severity: 'ATENCAO',
    })
    expect(budgetOverAlerts(near)).toEqual([])
  })

  it('não dispara abaixo de 80%, com gasto de outro mês ou em "Metas/Reserva"', () => {
    const data = context({
      budgets: [...budgets, { categoryId: 'cat-metas-reserva', limit: 10, month: MONTH }],
      transactions: [
        tx('SAIDA', 799.99, '2026-12-05', 'cat-alimentacao'),
        tx('SAIDA', 5000, '2026-11-05', 'cat-alimentacao'),
        tx('SAIDA', 500, '2026-12-05', 'cat-metas-reserva'),
      ],
    })
    expect([...budgetOverAlerts(data), ...budgetNearAlerts(data)]).toEqual([])
  })
})

describe('regra 3 e 4: contas', () => {
  const bill = (dueDate, paidAt = null, type = 'PAGAR') => ({
    id: `bill-${dueDate}`,
    type,
    description: 'Luz',
    amount: 187.4,
    dueDate,
    paidAt,
  })

  it('vencida → crítico, com os dias de atraso', () => {
    const [alert] = billOverdueAlerts(context({ bills: [bill('2026-12-07')] }))
    expect(alert).toMatchObject({
      key: 'conta-vencida:bill-2026-12-07:2026-12',
      severity: 'CRITICO',
      title: 'Conta vencida: Luz',
      message: `R$${NBSP}187,40 a pagar, vencida há 3 dias.`,
    })
    expect(
      billOverdueAlerts(context({ bills: [bill('2026-12-09', null, 'RECEBER')] }))[0].message,
    ).toBe(`R$${NBSP}187,40 a receber, vencida há 1 dia.`)
  })

  it('vencendo hoje ou em até 3 dias → atenção', () => {
    expect(billDueSoonAlerts(context({ bills: [bill('2026-12-10')] }))[0].title).toBe(
      'Luz vence hoje',
    )
    expect(billDueSoonAlerts(context({ bills: [bill('2026-12-13')] }))[0].title).toBe(
      'Luz vence em 3 dias',
    )
  })

  it('não dispara para conta paga, nem com mais de 3 dias para vencer', () => {
    const data = context({ bills: [bill('2026-12-01', '2026-12-01'), bill('2026-12-14')] })
    expect([...billOverdueAlerts(data), ...billDueSoonAlerts(data)]).toEqual([])
  })
})

describe('regra 5: saldo vai ficar negativo', () => {
  const toPay = (amount, dueDate = '2026-12-20', paidAt = null) => ({
    id: 'b',
    type: 'PAGAR',
    description: 'Aluguel',
    amount,
    dueDate,
    paidAt,
  })

  it('saldo − contas a pagar pendentes do mês < 0 → crítico', () => {
    const [alert] = negativeBalanceAlerts(context({ balance: 1000, bills: [toPay(1800)] }))
    expect(alert).toMatchObject({
      key: 'saldo-negativo:saldo:2026-12',
      severity: 'CRITICO',
      message: `As contas a pagar deste mês somam R$${NBSP}1.800,00, mais que o saldo de R$${NBSP}1.000,00.`,
    })
  })

  it('não dispara se o saldo cobre, se a conta é de outro mês ou já foi paga', () => {
    expect(negativeBalanceAlerts(context({ balance: 1800, bills: [toPay(1800)] }))).toEqual([])
    expect(
      negativeBalanceAlerts(context({ balance: 0, bills: [toPay(1800, '2027-01-10')] })),
    ).toEqual([])
    expect(
      negativeBalanceAlerts(
        context({ balance: 0, bills: [toPay(1800, '2026-12-05', '2026-12-05')] }),
      ),
    ).toEqual([])
  })
})

describe('regra 6: mês no vermelho', () => {
  it('despesas do mês maiores que as receitas → atenção; iguais não', () => {
    const red = context({
      transactions: [
        tx('ENTRADA', 100, '2026-12-01', 'cat-salario'),
        tx('SAIDA', 100.01, '2026-12-02', 'cat-lazer'),
      ],
    })
    expect(redMonthAlerts(red)[0]).toMatchObject({
      key: 'mes-vermelho:mes:2026-12',
      severity: 'ATENCAO',
    })
    const even = context({
      transactions: [
        tx('ENTRADA', 100, '2026-12-01', 'cat-salario'),
        tx('SAIDA', 100, '2026-12-02', 'cat-lazer'),
      ],
    })
    expect(redMonthAlerts(even)).toEqual([])
  })
})

describe('regra 7: meta em risco', () => {
  const goal = (overrides) => ({
    id: 'goal-1',
    name: 'Viagem',
    targetAmount: 1000,
    createdAt: '2026-01-01',
    deadline: '2027-06-30',
    accumulated: 900,
    ...overrides,
  })

  it('atrasada → atenção, com mensagem de prazo passado quando for o caso', () => {
    const late = goalRiskAlerts(
      context({ goals: [goal({ deadline: '2026-12-01', accumulated: 400 })] }),
    )
    expect(late[0]).toMatchObject({
      key: 'meta-risco:goal-1:2026-12',
      title: 'Meta "Viagem" em risco',
      message: 'O prazo passou com 40% guardado.',
    })
  })

  it('prazo em até 30 dias e abaixo do esperado → atenção', () => {
    // Criada em 01/12, prazo em 09/01: 9 de 39 dias passados → esperado ~23%; guardou 20%
    const alerts = goalRiskAlerts(
      context({
        goals: [goal({ createdAt: '2026-12-01', deadline: '2027-01-09', accumulated: 200 })],
      }),
    )
    expect(alerts[0].message).toBe('Está com 20% guardado; considere aumentar os aportes.')
  })

  it('não dispara para meta concluída ou em dia', () => {
    expect(
      goalRiskAlerts(context({ goals: [goal({ deadline: '2026-12-01', accumulated: 1000 })] })),
    ).toEqual([])
    expect(goalRiskAlerts(context({ goals: [goal()] }))).toEqual([])
  })
})

describe('regra 8: gasto fora do padrão', () => {
  const history = [
    tx('SAIDA', 100, '2026-09-05', 'cat-lazer'),
    tx('SAIDA', 100, '2026-10-05', 'cat-lazer'),
    tx('SAIDA', 100, '2026-11-30', 'cat-lazer'),
  ]

  it('despesa do mês maior que o dobro da média dos 3 meses anteriores → atenção', () => {
    const big = tx('SAIDA', 200.01, '2026-12-03', 'cat-lazer', 'Show')
    const [alert] = unusualSpendingAlerts(context({ transactions: [...history, big] }))
    expect(alert).toMatchObject({
      key: `gasto-fora-padrao:${big.id}:2026-12`,
      title: 'Gasto alto em Lazer',
      message: `"Show" (R$${NBSP}200,01) é mais que o dobro da sua média de R$${NBSP}100,00.`,
    })
  })

  it('não dispara no dobro exato, sem histórico, com histórico antigo ou em "Metas/Reserva"', () => {
    const cases = [
      [...history, tx('SAIDA', 200, '2026-12-03', 'cat-lazer')],
      [tx('SAIDA', 5000, '2026-12-03', 'cat-moradia')],
      [tx('SAIDA', 10, '2026-08-31', 'cat-lazer'), tx('SAIDA', 5000, '2026-12-03', 'cat-lazer')],
      [
        tx('SAIDA', 10, '2026-11-01', 'cat-metas-reserva'),
        tx('SAIDA', 5000, '2026-12-03', 'cat-metas-reserva'),
      ],
    ]
    for (const transactions of cases) {
      expect(unusualSpendingAlerts(context({ transactions }))).toEqual([])
    }
  })
})

describe('generateAlerts', () => {
  // Dados em que as 8 regras disparam ao mesmo tempo
  const scenario = {
    categories,
    transactions: [
      tx('SAIDA', 100, '2026-09-05', 'cat-lazer'),
      tx('SAIDA', 100, '2026-10-05', 'cat-lazer'),
      tx('SAIDA', 100, '2026-11-05', 'cat-lazer'),
      tx('SAIDA', 350, '2026-12-02', 'cat-lazer', 'Show'), // fora do padrão e estoura Lazer
      tx('SAIDA', 850, '2026-12-03', 'cat-alimentacao'), // perto do limite de Alimentação
      tx('ENTRADA', 500, '2026-12-05', 'cat-salario'), // mês no vermelho: 1200 > 500
      tx('SAIDA', 300, '2026-12-06', 'cat-metas-reserva', 'Aporte: Viagem'),
    ],
    budgets: [
      { categoryId: 'cat-lazer', limit: 300, month: MONTH },
      { categoryId: 'cat-alimentacao', limit: 1000, month: MONTH },
    ],
    bills: [
      {
        id: 'b1',
        type: 'PAGAR',
        description: 'Luz',
        amount: 187.4,
        dueDate: '2026-12-08',
        paidAt: null,
      },
      {
        id: 'b2',
        type: 'PAGAR',
        description: 'Internet',
        amount: 99.9,
        dueDate: '2026-12-12',
        paidAt: null,
      },
    ],
    goals: [
      {
        id: 'g1',
        name: 'Viagem',
        targetAmount: 5000,
        createdAt: '2026-01-01',
        deadline: '2026-11-30',
        accumulated: 300,
      },
    ],
  }

  it('as 8 regras, com os críticos primeiro e a ordem da tabela dentro de cada nível', () => {
    expect(generateAlerts(scenario, TODAY).map((a) => `${a.severity} ${a.rule}`)).toEqual([
      'CRITICO orcamento-estourado',
      'CRITICO conta-vencida',
      'CRITICO saldo-negativo',
      'ATENCAO orcamento-perto',
      'ATENCAO conta-vencendo',
      'ATENCAO mes-vermelho',
      'ATENCAO meta-risco',
      'ATENCAO gasto-fora-padrao',
    ])
  })

  it('mesmo resultado que a função do frontend (FE22) para os mesmos dados', () => {
    expect(generateAlerts(scenario, TODAY)).toEqual(frontendAlerts(scenario, TODAY))
    // E sem nenhum alerta, também iguais
    const quiet = { ...base, transactions: [tx('ENTRADA', 100, '2026-12-01', 'cat-salario')] }
    expect(generateAlerts(quiet, TODAY)).toEqual(frontendAlerts(quiet, TODAY))
  })

  it('usa o saldo dado em vez de somar as transações (o serviço manda só os últimos meses)', () => {
    const bills = [
      {
        id: 'b',
        type: 'PAGAR',
        description: 'Aluguel',
        amount: 100,
        dueDate: '2026-12-20',
        paidAt: null,
      },
    ]
    expect(generateAlerts({ ...base, bills, balance: 50 }, TODAY).map((a) => a.rule)).toContain(
      'saldo-negativo',
    )
    expect(generateAlerts({ ...base, bills, balance: 500 }, TODAY)).toEqual([])
  })
})
