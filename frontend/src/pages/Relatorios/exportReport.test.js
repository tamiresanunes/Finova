import { describe, expect, it } from 'vitest'
import { calcCategoryReport, calcMonthComparison } from '../../utils/finance/index.js'
import {
  buildCategoryCsv,
  buildCategoryPdf,
  buildComparisonCsv,
  buildComparisonPdf,
  comparisonRange,
  reportFileName,
  reportTransactions,
} from './exportReport.js'

const categories = [
  { id: 'salario', name: 'Salário', type: 'ENTRADA', color: '#059669', isSystem: false },
  { id: 'moradia', name: 'Moradia', type: 'SAIDA', color: '#4f46e5', isSystem: false },
  { id: 'metas', name: 'Metas/Reserva', type: null, color: '#818cf8', isSystem: true },
]
const transactions = [
  {
    date: '2026-11-05',
    type: 'ENTRADA',
    amount: 6200,
    categoryId: 'salario',
    description: 'Salário',
  },
  {
    date: '2026-11-10',
    type: 'SAIDA',
    amount: 1800.5,
    categoryId: 'moradia',
    description: 'Aluguel; condomínio "novo"',
  },
  {
    date: '2026-11-06',
    type: 'SAIDA',
    amount: 600,
    categoryId: 'metas',
    description: 'Aporte: Reserva',
  },
  {
    date: '2026-10-31',
    type: 'SAIDA',
    amount: 99,
    categoryId: 'moradia',
    description: 'Fora do período',
  },
]
const FROM = '2026-11-01'
const TO = '2026-11-30'

describe('exportação: CSV', () => {
  const rows = reportTransactions(transactions, categories, FROM, TO)

  it('usa só as transações do período, sem aportes, em ordem de data', () => {
    expect(rows.map((t) => t.description)).toEqual(['Salário', 'Aluguel; condomínio "novo"'])
  })

  it('tem BOM, separador ";", vírgula decimal e as colunas pedidas', () => {
    const csv = buildCategoryCsv(rows)
    expect(csv.startsWith('﻿')).toBe(true)
    const lines = csv.slice(1).split('\r\n')
    expect(lines[0]).toBe('Data;Descrição;Categoria;Tipo;Valor')
    expect(lines[1]).toBe('05/11/2026;Salário;Salário;Receita;6200,00')
    // Texto com ";" ou aspas vai entre aspas, com as aspas duplicadas
    expect(lines[2]).toBe('10/11/2026;"Aluguel; condomínio ""novo""";Moradia;Despesa;1800,50')
  })

  it('a aba "Comparar" exporta a tabela comparativa', () => {
    const comparison = calcMonthComparison(transactions, categories, ['2026-10', '2026-11'])
    const lines = buildComparisonCsv(comparison).slice(1).split('\r\n')
    expect(lines[0]).toBe('Indicador;outubro de 2026;novembro de 2026')
    expect(lines[1]).toBe('Receitas;0,00;6200,00')
    expect(lines[2]).toBe('Despesas;99,00;1800,50')
    expect(lines[4]).toBe('Taxa de poupança (%);;70,96')
  })

  it('nome do arquivo com o período', () => {
    expect(reportFileName(FROM, TO, 'csv')).toBe('finova-relatorio_2026-11-01_2026-11-30.csv')
    expect(comparisonRange(['2026-02', '2026-03'])).toEqual({
      from: '2026-02-01',
      to: '2026-03-31',
    })
  })
})

describe('exportação: PDF', () => {
  it('gera o relatório por categoria com cabeçalho, período, resumo e transações', async () => {
    const report = calcCategoryReport(transactions, categories, FROM, TO)
    const doc = await buildCategoryPdf({
      from: FROM,
      to: TO,
      report,
      transactions: reportTransactions(transactions, categories, FROM, TO),
    })
    const content = doc.output()
    expect(doc.getNumberOfPages()).toBeGreaterThan(0)
    expect(content).toContain('Finova')
    expect(content).toContain('01/11/2026 a 30/11/2026')
    expect(content).toContain('Despesas por categoria')
    expect(content).toContain('Transações')
    expect(content).not.toContain('Aporte: Reserva')
  })

  it('gera a comparação entre meses', async () => {
    const comparison = calcMonthComparison(transactions, categories, ['2026-10', '2026-11'])
    const content = (await buildComparisonPdf(comparison)).output()
    expect(content).toContain('Compara')
    expect(content).toContain('Maiores despesas de cada m')
  })
})
