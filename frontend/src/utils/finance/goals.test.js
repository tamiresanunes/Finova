// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  GOAL_STATUS,
  calcGoalAccumulated,
  calcGoalExpectedProgress,
  calcGoalProgress,
  calcGoalStatus,
  describeGoal,
} from './goals.js'

// Meta de 100 dias: 01/01/2026 a 11/04/2026
const goal = (accumulated, overrides = {}) => ({
  targetAmount: 1000,
  accumulated,
  createdAt: '2026-01-01T12:00:00.000Z',
  deadline: '2026-04-11',
  ...overrides,
})

describe('calcGoalAccumulated', () => {
  it('soma os aportes e desconta os resgates', () => {
    expect(calcGoalAccumulated([{ amount: 500 }, { amount: 250.1 }, { amount: -100.05 }])).toBe(
      650.05,
    )
  })

  it('é 0 para meta sem aportes', () => {
    expect(calcGoalAccumulated([])).toBe(0)
  })
})

describe('calcGoalProgress', () => {
  it('é o acumulado sobre o alvo, em %', () => {
    expect(calcGoalProgress(250, 1000)).toBe(25)
  })

  it('fica entre 0 e 100', () => {
    expect(calcGoalProgress(0, 1000)).toBe(0)
    expect(calcGoalProgress(1500, 1000)).toBe(100)
    expect(calcGoalProgress(-50, 1000)).toBe(0)
  })
})

describe('calcGoalExpectedProgress', () => {
  it('é o tempo decorrido sobre o tempo total', () => {
    expect(calcGoalExpectedProgress(goal(0), '2026-01-01')).toBe(0)
    expect(calcGoalExpectedProgress(goal(0), '2026-02-20')).toBe(50)
    expect(calcGoalExpectedProgress(goal(0), '2026-12-31')).toBe(100)
  })

  it('é 100 quando o prazo é o próprio dia da criação', () => {
    expect(calcGoalExpectedProgress(goal(0, { deadline: '2026-01-01' }), '2026-01-01')).toBe(100)
  })
})

describe('calcGoalStatus', () => {
  it('Concluída quando o acumulado chega ao alvo, mesmo depois do prazo', () => {
    expect(calcGoalStatus(goal(1000), '2026-02-20')).toBe(GOAL_STATUS.COMPLETED)
    expect(calcGoalStatus(goal(1200), '2026-12-31')).toBe(GOAL_STATUS.COMPLETED)
  })

  it('Atrasada quando o prazo passou sem concluir', () => {
    expect(calcGoalStatus(goal(990), '2026-04-12')).toBe(GOAL_STATUS.LATE)
  })

  it('Em dia no último dia do prazo, se o progresso acompanha', () => {
    expect(calcGoalStatus(goal(950), '2026-04-11')).toBe(GOAL_STATUS.ON_TRACK)
  })

  it('Atrasada só quando fica mais de 10 p.p. abaixo do esperado', () => {
    // Esperado no dia 20/02: 50%
    expect(calcGoalStatus(goal(400), '2026-02-20')).toBe(GOAL_STATUS.ON_TRACK) // exatamente 10 p.p.
    expect(calcGoalStatus(goal(399), '2026-02-20')).toBe(GOAL_STATUS.LATE)
  })

  it('meta sem aportes começa em dia', () => {
    expect(calcGoalStatus(goal(0), '2026-01-05')).toBe(GOAL_STATUS.ON_TRACK)
  })
})

describe('describeGoal', () => {
  it('traz progresso, quanto falta, progresso esperado e status, como a API', () => {
    expect(describeGoal(goal(250.5), '2026-02-20')).toEqual({
      accumulated: 250.5,
      progressPercent: 25.05,
      remaining: 749.5,
      expectedProgressPercent: 50,
      status: GOAL_STATUS.LATE,
    })
  })

  it('acumulado acima do alvo: 100% e nada falta', () => {
    expect(describeGoal(goal(1200), '2026-02-20')).toMatchObject({
      progressPercent: 100,
      remaining: 0,
      status: GOAL_STATUS.COMPLETED,
    })
  })
})
