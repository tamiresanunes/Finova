// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { SEVERITY, generateAlerts } from './alerts.js'

const TODAY = '2026-11-25'

const categories = [
  { id: 'salario', name: 'Salário', type: 'ENTRADA', isSystem: false },
  { id: 'lazer', name: 'Lazer', type: 'SAIDA', isSystem: false },
  { id: 'mercado', name: 'Alimentação', type: 'SAIDA', isSystem: false },
  { id: 'metas', name: 'Metas/Reserva', type: null, isSystem: true },
]

let seq = 0
const tx = (date, type, amount, categoryId, description = 'Item') => ({
  id: `t${++seq}`,
  date,
  type,
  amount,
  categoryId,
  description,
})

// Mês com receita bem maior que despesa: nenhuma regra dispara
const salary = tx('2026-11-05', 'ENTRADA', 5000, 'salario', 'Salário')

const run = (data) =>
  generateAlerts(
    { transactions: [salary], categories, budgets: [], bills: [], goals: [], ...data },
    TODAY,
  )
const rules = (alerts) => alerts.map((a) => a.rule)

const bill = (overrides) => ({
  id: 'b1',
  type: 'PAGAR',
  description: 'Luz',
  amount: 100,
  dueDate: '2026-11-30',
  paidAt: null,
  ...overrides,
})

const goal = (overrides) => ({
  id: 'g1',
  name: 'Viagem',
  targetAmount: 1000,
  accumulated: 500,
  createdAt: '2026-01-01T12:00:00.000Z',
  deadline: '2027-01-01',
  ...overrides,
})

describe('generateAlerts', () => {
  it('sem nenhuma condição, não gera alertas', () => {
    expect(run({})).toEqual([])
  })

  it('orçamento estourado (> 100%) é crítico; entre 80% e 100% é atenção', () => {
    const transactions = [
      salary,
      tx('2026-11-10', 'SAIDA', 210, 'lazer'),
      tx('2026-11-10', 'SAIDA', 85, 'mercado'),
    ]
    const budgets = [
      { categoryId: 'lazer', limit: 200, month: '2026-11' },
      { categoryId: 'mercado', limit: 100, month: '2026-11' },
    ]
    const alerts = run({ transactions, budgets })
    expect(alerts.map((a) => [a.rule, a.severity])).toEqual([
      ['orcamento-estourado', SEVERITY.CRITICAL],
      ['orcamento-perto', SEVERITY.WARNING],
    ])
    expect(alerts[0].title).toBe('Orçamento de Lazer estourado')
  })

  it('orçamento abaixo de 80% não alerta', () => {
    const transactions = [salary, tx('2026-11-10', 'SAIDA', 79, 'lazer')]
    expect(
      run({ transactions, budgets: [{ categoryId: 'lazer', limit: 100, month: '2026-11' }] }),
    ).toEqual([])
  })

  it('conta vencida é crítica; vencendo em até 3 dias é atenção', () => {
    const alerts = run({
      bills: [
        bill({ id: 'vencida', dueDate: '2026-11-22' }),
        bill({ id: 'hoje', dueDate: TODAY }),
        bill({ id: 'em3', dueDate: '2026-11-28' }),
        bill({ id: 'em4', dueDate: '2026-11-29' }),
        bill({ id: 'paga', dueDate: '2026-11-20', paidAt: '2026-11-19' }),
      ],
    })
    expect(alerts.map((a) => a.key)).toEqual([
      'conta-vencida:vencida:2026-11',
      'conta-vencendo:hoje:2026-11',
      'conta-vencendo:em3:2026-11',
    ])
    expect(alerts[0].message).toContain('vencida há 3 dias')
    expect(alerts[1].title).toBe('Luz vence hoje')
  })

  it('saldo vai ficar negativo quando as contas a pagar do mês passam do saldo', () => {
    const transactions = [tx('2026-11-01', 'ENTRADA', 300, 'salario')]
    expect(
      rules(run({ transactions, bills: [bill({ amount: 301, dueDate: '2026-11-30' })] })),
    ).toContain('saldo-negativo')
    expect(
      rules(run({ transactions, bills: [bill({ amount: 300, dueDate: '2026-11-30' })] })),
    ).not.toContain('saldo-negativo')
    // Contas de outro mês não entram
    expect(
      rules(run({ transactions, bills: [bill({ amount: 900, dueDate: '2026-12-10' })] })),
    ).not.toContain('saldo-negativo')
  })

  it('mês no vermelho quando as despesas passam das receitas do mês', () => {
    const transactions = [
      tx('2026-11-01', 'ENTRADA', 100, 'salario'),
      tx('2026-11-02', 'SAIDA', 101, 'lazer'),
    ]
    expect(rules(run({ transactions }))).toEqual(['mes-vermelho'])
    const balanced = [
      tx('2026-11-01', 'ENTRADA', 100, 'salario'),
      tx('2026-11-02', 'SAIDA', 100, 'lazer'),
    ]
    expect(run({ transactions: balanced })).toEqual([])
  })

  it('meta em risco: atrasada ou prazo em até 30 dias abaixo do esperado; concluída não alerta', () => {
    const alerts = run({
      goals: [
        goal({ id: 'atrasada', deadline: '2026-11-01' }),
        goal({
          id: 'perto',
          createdAt: '2026-11-01T12:00:00.000Z',
          deadline: '2026-12-15',
          accumulated: 300,
        }),
        goal({
          id: 'em-dia',
          createdAt: '2026-11-01T12:00:00.000Z',
          deadline: '2027-11-01',
          accumulated: 100,
        }),
        goal({ id: 'concluida', deadline: '2026-10-01', accumulated: 1000 }),
      ],
    })
    expect(alerts.map((a) => a.key)).toEqual([
      'meta-risco:atrasada:2026-11',
      'meta-risco:perto:2026-11',
    ])
  })

  it('gasto fora do padrão: mais que o dobro da média da categoria nos 3 meses anteriores', () => {
    const history = [
      tx('2026-08-10', 'SAIDA', 100, 'mercado'),
      tx('2026-09-10', 'SAIDA', 120, 'mercado'),
      tx('2026-10-10', 'SAIDA', 80, 'mercado'),
      tx('2026-07-10', 'SAIDA', 5000, 'mercado'), // fora da janela de 3 meses
    ]
    const high = tx('2026-11-10', 'SAIDA', 201, 'mercado', 'Atacado')
    const normal = tx('2026-11-11', 'SAIDA', 200, 'mercado', 'Feira')
    const goalTransfer = tx('2026-11-12', 'SAIDA', 9000, 'metas') // Metas/Reserva não entra
    const bigIncome = tx('2026-11-06', 'ENTRADA', 20000, 'salario') // evita o alerta de mês no vermelho
    const alerts = run({
      transactions: [salary, bigIncome, ...history, high, normal, goalTransfer],
    })
    expect(alerts.map((a) => a.key)).toEqual([`gasto-fora-padrao:${high.id}:2026-11`])
  })

  it('sem histórico na categoria, não há média para comparar', () => {
    expect(run({ transactions: [salary, tx('2026-11-10', 'SAIDA', 900, 'lazer')] })).toEqual([])
  })

  it('críticos aparecem antes dos de atenção e cada alerta tem link', () => {
    const transactions = [
      tx('2026-11-01', 'ENTRADA', 100, 'salario'),
      tx('2026-11-02', 'SAIDA', 150, 'lazer'),
    ]
    const alerts = run({ transactions, bills: [bill({ id: 'x', dueDate: '2026-11-20' })] })
    // Conta vencida e saldo negativo (críticos) antes de mês no vermelho (atenção)
    expect(alerts.map((a) => a.rule)).toEqual(['conta-vencida', 'saldo-negativo', 'mes-vermelho'])
    expect(alerts.map((a) => a.severity)).toEqual([
      SEVERITY.CRITICAL,
      SEVERITY.CRITICAL,
      SEVERITY.WARNING,
    ])
    expect(alerts.every((a) => a.link.startsWith('/'))).toBe(true)
  })

  it('não altera os dados recebidos', () => {
    const data = {
      transactions: [salary],
      categories,
      budgets: [],
      bills: [bill({})],
      goals: [goal({})],
    }
    const copy = structuredClone(data)
    generateAlerts(data, TODAY)
    expect(data).toEqual(copy)
  })
})
