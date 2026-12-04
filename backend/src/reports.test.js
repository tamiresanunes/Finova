import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from './app.js'
import { signToken } from './lib/token.js'
import { validateCompareMonths, validateReportPeriod } from './validators/reportValidator.js'

// As rotas com o banco real estão em tests/integration/reports.test.js; aqui, a validação.
const detailsOf = (fn) => {
  try {
    fn()
  } catch (error) {
    return error.details
  }
  return []
}

describe('validateReportPeriod (RN17.1, RN19.1)', () => {
  it('qualquer intervalo de datas, de até 24 meses', () => {
    expect(validateReportPeriod({ from: '2026-11-15', to: '2026-11-15' })).toEqual({
      from: '2026-11-15',
      to: '2026-11-15',
    })
    expect(validateReportPeriod({ from: '2025-01-01', to: '2026-12-31' }).to).toBe('2026-12-31')
    expect(detailsOf(() => validateReportPeriod({ from: '2025-01-01', to: '2027-01-01' }))).toEqual(
      [{ field: 'to', message: 'Escolha um período de até 24 meses.' }],
    )
  })

  it('data inicial depois da final, ou datas inválidas → erro', () => {
    expect(
      detailsOf(() => validateReportPeriod({ from: '2026-12-01', to: '2026-11-30' }))[0].field,
    ).toBe('to')
    expect(
      detailsOf(() => validateReportPeriod({ from: '2026-02-30' })).map((d) => d.field),
    ).toEqual(['from', 'to'])
  })
})

describe('validateCompareMonths (RF18)', () => {
  it('de 2 a 6 meses, separados por vírgula, em ordem e sem repetidos', () => {
    expect(validateCompareMonths({ months: '2026-11, 2026-10,2026-11' })).toEqual({
      months: ['2026-10', '2026-11'],
    })
    expect(validateCompareMonths({ months: ['2026-10', '2026-11'] }).months).toHaveLength(2)
  })

  it('menos de 2, mais de 6 ou mês inválido → erro', () => {
    const seven = ['01', '02', '03', '04', '05', '06', '07'].map((m) => `2026-${m}`).join(',')
    for (const months of ['2026-11', seven, '2026-11,2026-13', undefined]) {
      expect(detailsOf(() => validateCompareMonths({ months }))[0].field).toBe('months')
    }
  })
})

describe('rotas de relatórios', () => {
  it('parâmetros inválidos → 400 antes de ir ao banco; sem token → 401', async () => {
    const auth = { Authorization: `Bearer ${signToken('user-a')}` }
    expect((await request(app).get('/api/reports/categories?from=x').set(auth)).status).toBe(400)
    expect((await request(app).get('/api/reports/compare?months=2026-11').set(auth)).status).toBe(
      400,
    )
    expect((await request(app).get('/api/reports/categories')).status).toBe(401)
  })
})
