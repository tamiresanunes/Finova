import { describe, expect, it } from 'vitest'
import {
  GOAL_STATUS,
  calcGoalExpectedProgress,
  calcGoalProgress,
  calcGoalStatus,
  describeGoal,
} from './goals.js'
import { diffDays, today } from './period.js'

// Meta de 100 dias: criada em 01/01 e com prazo em 11/04 (2026 não é bissexto)
const goal = (accumulated, overrides = {}) => ({
  accumulated,
  targetAmount: 1000,
  createdAt: '2026-01-01',
  deadline: '2026-04-11',
  ...overrides,
})

describe('progresso (RN06.1, RN15.1)', () => {
  it('acumulado ÷ alvo, entre 0 e 100', () => {
    expect(calcGoalProgress(250, 1000)).toBe(25)
    expect(calcGoalProgress(1500, 1000)).toBe(100)
    expect(calcGoalProgress(-50, 1000)).toBe(0)
  })

  it('esperado = tempo decorrido ÷ tempo total', () => {
    expect(diffDays('2026-01-01', '2026-04-11')).toBe(100)
    expect(calcGoalExpectedProgress(goal(0), '2026-01-31')).toBe(30)
    expect(calcGoalExpectedProgress(goal(0), '2025-12-01')).toBe(0) // antes de criar
    expect(calcGoalExpectedProgress(goal(0), '2026-06-01')).toBe(100) // depois do prazo
    // Prazo no mesmo dia da criação: espera-se 100% desde já
    expect(calcGoalExpectedProgress(goal(0, { deadline: '2026-01-01' }), '2026-01-01')).toBe(100)
  })
})

describe('status (RN16.1, RN16.2)', () => {
  it('Concluída quando o acumulado chega exatamente ao alvo, mesmo atrasada', () => {
    expect(calcGoalStatus(goal(1000), '2026-02-01')).toBe(GOAL_STATUS.COMPLETED)
    expect(calcGoalStatus(goal(1000), '2026-12-31')).toBe(GOAL_STATUS.COMPLETED)
    expect(calcGoalStatus(goal(999.99), '2026-01-01')).not.toBe(GOAL_STATUS.COMPLETED)
  })

  it('no dia do prazo ainda não está atrasada pelo prazo; no dia seguinte, está', () => {
    // No dia do prazo espera-se 100%: com 95% está a 5 p.p., dentro da tolerância
    expect(calcGoalStatus(goal(950), '2026-04-11')).toBe(GOAL_STATUS.ON_TRACK)
    expect(calcGoalStatus(goal(950), '2026-04-12')).toBe(GOAL_STATUS.LATE)
  })

  it('até 10 p.p. abaixo do esperado está Em dia; mais que isso, Atrasada', () => {
    // Em 31/01 espera-se 30%
    expect(calcGoalStatus(goal(200), '2026-01-31')).toBe(GOAL_STATUS.ON_TRACK) // 10 p.p. exatos
    expect(calcGoalStatus(goal(199.99), '2026-01-31')).toBe(GOAL_STATUS.LATE)
    expect(calcGoalStatus(goal(600), '2026-01-31')).toBe(GOAL_STATUS.ON_TRACK) // adiantada
  })

  it('meta nova, sem aportes, começa Em dia', () => {
    expect(calcGoalStatus(goal(0), '2026-01-01')).toBe(GOAL_STATUS.ON_TRACK)
  })
})

describe('describeGoal', () => {
  it('traz acumulado, progresso, quanto falta, esperado e status', () => {
    expect(describeGoal(goal(250.4), '2026-01-31')).toEqual({
      accumulated: 250.4,
      progressPercent: expect.closeTo(25.04), // mesma conta do frontend; a tela arredonda
      remaining: 749.6,
      expectedProgressPercent: 30,
      status: GOAL_STATUS.ON_TRACK,
    })
    expect(describeGoal(goal(1200), '2026-01-31').remaining).toBe(0)
  })
})

describe('today', () => {
  it('é o dia no Brasil, não o do servidor em UTC', () => {
    expect(today(new Date('2027-01-01T02:00:00Z'))).toBe('2026-12-31')
    expect(today(new Date('2027-01-01T03:00:00Z'))).toBe('2027-01-01')
  })
})
