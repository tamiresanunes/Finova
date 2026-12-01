import { describe, expect, it } from 'vitest'
import {
  formatCurrency,
  formatDate,
  formatPercent,
  formatPhone,
  parseMoneyInput,
  toDate,
} from './format.js'

// O Intl usa espaço não separável entre "R$" e o número
const NBSP = ' '

describe('formatCurrency', () => {
  it('formata em reais com milhar e centavos', () => {
    expect(formatCurrency(1234.56)).toBe(`R$${NBSP}1.234,56`)
    expect(formatCurrency(0)).toBe(`R$${NBSP}0,00`)
    expect(formatCurrency(1000000)).toBe(`R$${NBSP}1.000.000,00`)
  })

  it('arredonda para dois decimais', () => {
    expect(formatCurrency(10.005)).toBe(`R$${NBSP}10,01`)
    expect(formatCurrency(0.1 + 0.2)).toBe(`R$${NBSP}0,30`)
  })

  it('mostra valores negativos com o sinal de menos (−), igual às listas', () => {
    expect(formatCurrency(-50)).toBe(`−R$${NBSP}50,00`)
  })

  it('mostra o sinal de positivo quando pedido', () => {
    expect(formatCurrency(50, { signDisplay: 'exceptZero' })).toBe(`+R$${NBSP}50,00`)
    expect(formatCurrency(-50, { signDisplay: 'exceptZero' })).toBe(`−R$${NBSP}50,00`)
  })

  it('aceita números em texto', () => {
    expect(formatCurrency('99.9')).toBe(`R$${NBSP}99,90`)
  })

  it('devolve "—" quando não há valor', () => {
    expect(formatCurrency(null)).toBe('—')
    expect(formatCurrency(undefined)).toBe('—')
    expect(formatCurrency('abc')).toBe('—')
  })
})

describe('formatPhone', () => {
  it('formata celular e fixo enquanto digita', () => {
    expect(formatPhone('')).toBe('')
    expect(formatPhone('1')).toBe('(1')
    expect(formatPhone('1199')).toBe('(11) 99')
    expect(formatPhone('11999990000')).toBe('(11) 99999-0000')
    expect(formatPhone('1133334444')).toBe('(11) 3333-4444')
  })

  it('ignora letras e dígitos a mais', () => {
    expect(formatPhone('(11) 9abc9999-00001234')).toBe('(11) 99999-0000')
  })
})

describe('formatDate', () => {
  it('formata "AAAA-MM-DD" sem mudar o dia por causa do fuso', () => {
    expect(formatDate('2026-11-24')).toBe('24/11/2026')
    expect(formatDate('2026-01-01')).toBe('01/01/2026')
  })

  it('formata objetos Date', () => {
    expect(formatDate(new Date(2026, 4, 7))).toBe('07/05/2026')
  })

  it('devolve "—" para datas inválidas ou vazias', () => {
    expect(formatDate('')).toBe('—')
    expect(formatDate(null)).toBe('—')
    expect(formatDate('não é data')).toBe('—')
  })
})

describe('toDate', () => {
  it('lê datas sem horário no fuso local', () => {
    const date = toDate('2026-11-24')
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 10, 24])
  })
})

describe('parseMoneyInput', () => {
  it('trata os dígitos como centavos', () => {
    expect(parseMoneyInput('1')).toBe(0.01)
    expect(parseMoneyInput('123')).toBe(1.23)
    expect(parseMoneyInput('123456')).toBe(1234.56)
  })

  it('ignora "R$", pontos, vírgulas e espaços', () => {
    expect(parseMoneyInput(`R$${NBSP}1.234,567`)).toBe(12345.67)
  })

  it('devolve null quando não há valor', () => {
    expect(parseMoneyInput('')).toBeNull()
    expect(parseMoneyInput('R$ 0,00')).toBeNull()
    expect(parseMoneyInput('abc')).toBeNull()
  })

  it('limita a 12 dígitos', () => {
    expect(parseMoneyInput('99999999999999')).toBe(9999999999.99)
  })
})

describe('formatPercent', () => {
  it('formata percentuais de 0 a 100', () => {
    expect(formatPercent(45.6)).toBe('46%')
    expect(formatPercent(100)).toBe('100%')
    expect(formatPercent(125)).toBe('125%')
  })

  it('aceita casas decimais', () => {
    expect(formatPercent(12.345, 1)).toBe('12,3%')
    expect(formatPercent(-12.345, 1)).toBe('−12,3%')
  })
})
