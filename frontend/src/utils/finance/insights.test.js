// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { INSIGHT_TYPE, generateInsights } from './insights.js'

const MONTH = '2026-11'
const TODAY = '2026-11-20'
// Dia depois do fim do mês analisado: o mês já está fechado e a média não é proporcional
const CLOSED = '2026-12-10'

const categories = [
  { id: 'salario', name: 'Salário', type: 'ENTRADA', isSystem: false },
  { id: 'mercado', name: 'Alimentação', type: 'SAIDA', isSystem: false },
  { id: 'carro', name: 'Transporte', type: 'SAIDA', isSystem: false },
  { id: 'casa', name: 'Moradia', type: 'SAIDA', isSystem: false },
  { id: 'metas', name: 'Metas/Reserva', type: null, isSystem: true },
]

const tx = (date, type, amount, categoryId, description = 'Item') => ({
  date,
  type,
  amount,
  categoryId,
  description,
})

const run = (transactions, { goals = [], month = MONTH, today = TODAY } = {}) =>
  generateInsights({ transactions, categories, goals }, month, today)
const ofType = (insights, type) => insights.filter((i) => i.type === type)

describe('generateInsights', () => {
  it('sem dados, não gera nada', () => {
    expect(run([])).toEqual([])
  })

  describe('variação por categoria e reforço positivo', () => {
    // Média de Alimentação: 400; Transporte: 300
    const history = [
      tx('2026-09-10', 'SAIDA', 400, 'mercado'),
      tx('2026-10-10', 'SAIDA', 400, 'mercado'),
      tx('2026-09-12', 'SAIDA', 300, 'carro'),
      tx('2026-10-12', 'SAIDA', 300, 'carro'),
    ]

    it('avisa quando o gasto sobe pelo menos 15% e R$ 50 acima da média', () => {
      const insights = run([...history, tx('2026-11-10', 'SAIDA', 540, 'mercado')], {
        today: CLOSED,
      })
      const [variation] = ofType(insights, INSIGHT_TYPE.CATEGORY_VARIATION)
      expect(variation.message).toContain('35% a mais em Alimentação')
      expect(variation.impact).toBe(140)
    })

    it('elogia quando o gasto cai pelo menos 15% e R$ 50', () => {
      const insights = run(
        [
          ...history,
          tx('2026-11-10', 'SAIDA', 400, 'mercado'),
          tx('2026-11-12', 'SAIDA', 240, 'carro'),
        ],
        { today: CLOSED },
      )
      const [positive] = ofType(insights, INSIGHT_TYPE.POSITIVE)
      expect(positive.message).toContain('reduziu Transporte em 20%')
    })

    it('ignora variações abaixo de 15% ou de R$ 50', () => {
      const small = run([...history, tx('2026-11-10', 'SAIDA', 440, 'mercado')], { today: CLOSED }) // +10%
      expect(ofType(small, INSIGHT_TYPE.CATEGORY_VARIATION)).toEqual([])

      const cheap = run(
        [
          tx('2026-09-10', 'SAIDA', 100, 'mercado'),
          tx('2026-10-10', 'SAIDA', 100, 'mercado'),
          tx('2026-11-10', 'SAIDA', 140, 'mercado'), // +40%, mas só R$ 40
        ],
        { today: CLOSED },
      )
      expect(ofType(cheap, INSIGHT_TYPE.CATEGORY_VARIATION)).toEqual([])
    })

    it('no mês atual, compara com a média proporcional e só a partir do 7º dia', () => {
      // Dia 15 de 30: a média proporcional de Alimentação é 200
      const middle = run([...history, tx('2026-11-10', 'SAIDA', 300, 'mercado')], {
        today: '2026-11-15',
      })
      const [variation] = ofType(middle, INSIGHT_TYPE.CATEGORY_VARIATION)
      expect(variation.message).toContain(
        '50% a mais em Alimentação que sua média para esta altura do mês',
      )

      // Dia 1º: ainda sem gastos, mas isso não é economia
      const start = run(history, { today: '2026-11-01' })
      expect(ofType(start, INSIGHT_TYPE.POSITIVE)).toEqual([])
    })

    it('precisa de 2 meses de histórico', () => {
      const insights = run([
        tx('2026-10-10', 'SAIDA', 400, 'mercado'),
        tx('2026-11-10', 'SAIDA', 900, 'mercado'),
      ])
      expect(ofType(insights, INSIGHT_TYPE.CATEGORY_VARIATION)).toEqual([])
    })
  })

  describe('maior gasto', () => {
    it('mostra a categoria que mais pesa quando há 5 despesas no mês', () => {
      const expenses = [
        tx('2026-11-01', 'SAIDA', 420, 'casa'),
        tx('2026-11-02', 'SAIDA', 200, 'mercado'),
        tx('2026-11-03', 'SAIDA', 200, 'mercado'),
        tx('2026-11-04', 'SAIDA', 100, 'carro'),
        tx('2026-11-05', 'SAIDA', 80, 'carro'),
      ]
      const [top] = ofType(run(expenses), INSIGHT_TYPE.TOP_EXPENSE)
      expect(top.message).toBe('Moradia representa 42% das suas despesas do mês (R$ 420,00).')
    })

    it('com menos de 5 despesas, não aparece', () => {
      const expenses = [1, 2, 3, 4].map((d) => tx(`2026-11-0${d}`, 'SAIDA', 100, 'casa'))
      expect(ofType(run(expenses), INSIGHT_TYPE.TOP_EXPENSE)).toEqual([])
    })
  })

  describe('taxa de poupança', () => {
    it('mostra quanto da renda foi guardado, comparando com o mês anterior', () => {
      const insights = run([
        tx('2026-10-05', 'ENTRADA', 5000, 'salario'),
        tx('2026-10-10', 'SAIDA', 4400, 'casa'),
        tx('2026-11-05', 'ENTRADA', 5000, 'salario'),
        tx('2026-11-10', 'SAIDA', 4100, 'casa'),
      ])
      const [savings] = ofType(insights, INSIGHT_TYPE.SAVINGS_RATE)
      expect(savings.message).toBe('Você guardou 18% da sua renda neste mês (12% no mês anterior).')
    })

    it('sem receita no mês, não aparece', () => {
      expect(
        ofType(run([tx('2026-11-10', 'SAIDA', 100, 'casa')]), INSIGHT_TYPE.SAVINGS_RATE),
      ).toEqual([])
    })
  })

  describe('projeção do mês', () => {
    const expense = tx('2026-11-05', 'SAIDA', 1000, 'casa')

    it('projeta o gasto até o fim do mês a partir do 7º dia', () => {
      const [projection] = ofType(
        run([expense], { today: '2026-11-10' }),
        INSIGHT_TYPE.MONTH_PROJECTION,
      )
      expect(projection.message).toContain('você gastará R$ 3.000,00')
    })

    it('antes do 7º dia, ou em outro mês, não aparece', () => {
      expect(
        ofType(run([expense], { today: '2026-11-06' }), INSIGHT_TYPE.MONTH_PROJECTION),
      ).toEqual([])
      expect(
        ofType(
          run([expense], { month: '2026-11', today: '2026-12-15' }),
          INSIGHT_TYPE.MONTH_PROJECTION,
        ),
      ).toEqual([])
    })
  })

  describe('ritmo da meta', () => {
    it('diz quanto guardar por mês para cumprir a meta no prazo', () => {
      const goal = {
        id: 'g',
        name: 'Viagem',
        targetAmount: 3000,
        accumulated: 1200,
        createdAt: '2026-01-01T12:00:00.000Z',
        deadline: '2027-02-20',
      }
      const [pace] = ofType(run([], { goals: [goal] }), INSIGHT_TYPE.GOAL_PACE)
      expect(pace.message).toBe(
        'Para cumprir a meta no prazo, guarde R$ 600,00 por mês nos próximos 3 meses.',
      )
    })

    it('meta concluída ou com prazo vencido não aparece', () => {
      const done = {
        id: 'a',
        name: 'A',
        targetAmount: 100,
        accumulated: 100,
        createdAt: '2026-01-01',
        deadline: '2027-01-01',
      }
      const late = {
        id: 'b',
        name: 'B',
        targetAmount: 100,
        accumulated: 10,
        createdAt: '2026-01-01',
        deadline: '2026-11-01',
      }
      expect(ofType(run([], { goals: [done, late] }), INSIGHT_TYPE.GOAL_PACE)).toEqual([])
    })
  })

  describe('gastos que se repetem', () => {
    it('a mesma descrição em 3 meses seguidos vira insight', () => {
      const netflix = ['2026-09-06', '2026-10-06', '2026-11-06'].map((d) =>
        tx(d, 'SAIDA', 55, 'casa', 'Netflix'),
      )
      const [recurring] = ofType(run(netflix), INSIGHT_TYPE.RECURRING)
      expect(recurring.message).toBe('Netflix aparece todo mês: cerca de R$ 55,00 por mês.')
    })

    it('em só 2 meses, não aparece', () => {
      const twice = ['2026-10-06', '2026-11-06'].map((d) => tx(d, 'SAIDA', 55, 'casa', 'Netflix'))
      expect(ofType(run(twice), INSIGHT_TYPE.RECURRING)).toEqual([])
    })
  })

  it('mostra no máximo 5, do maior impacto para o menor, e ignora Metas/Reserva', () => {
    const months = ['2026-09', '2026-10', '2026-11']
    const transactions = months.flatMap((m) => [
      tx(`${m}-05`, 'ENTRADA', 6000, 'salario', 'Salário'),
      tx(`${m}-06`, 'SAIDA', 1800, 'casa', 'Aluguel'),
      tx(`${m}-07`, 'SAIDA', 55, 'mercado', 'Netflix'),
      tx(`${m}-08`, 'SAIDA', 300, 'carro', 'Combustível'),
      tx(`${m}-09`, 'SAIDA', 200, 'mercado', 'Feira'),
      tx(`${m}-10`, 'SAIDA', 900, 'metas', 'Aporte'),
    ])
    transactions.push(tx('2026-11-15', 'SAIDA', 600, 'mercado', 'Atacado'))
    const insights = run(transactions)

    expect(insights.length).toBeLessThanOrEqual(5)
    const impacts = insights.map((i) => i.impact)
    expect(impacts).toEqual([...impacts].sort((a, b) => b - a))
    expect(insights.some((i) => i.message.includes('Aporte'))).toBe(false)
  })

  it('não altera os dados recebidos', () => {
    const data = {
      transactions: [tx('2026-11-05', 'ENTRADA', 100, 'salario')],
      categories,
      goals: [],
    }
    const copy = structuredClone(data)
    generateInsights(data, MONTH, TODAY)
    expect(data).toEqual(copy)
  })
})
