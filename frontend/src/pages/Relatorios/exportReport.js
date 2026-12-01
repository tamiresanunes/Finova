import { formatMonth } from '../../utils/date.js'
import { formatCurrency, formatDate, formatPercent } from '../../utils/format.js'

// Exportação dos relatórios (RF20), gerada no navegador.
// O conteúdo é o mesmo da tela: mesmo período e sem os aportes e resgates de metas (RN20.2).

const BOM = '﻿'
const SEPARATOR = ';'
const TYPE_LABEL = { ENTRADA: 'Receita', SAIDA: 'Despesa' }

/** "finova-relatorio_2026-06-01_2026-11-30.pdf" */
export const reportFileName = (from, to, extension) => `finova-relatorio_${from}_${to}.${extension}`

const lastDayOf = (month) => {
  const [year, monthNumber] = month.split('-').map(Number)
  return `${month}-${String(new Date(year, monthNumber, 0).getDate()).padStart(2, '0')}`
}

/** Período coberto pelos meses comparados, para o nome do arquivo. */
export const comparisonRange = (months) => ({
  from: `${months[0]}-01`,
  to: lastDayOf(months[months.length - 1]),
})

// ---------- CSV ----------

const csvCell = (value) => {
  const text = String(value ?? '')
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}
const csvLine = (cells) => cells.map(csvCell).join(SEPARATOR)
// Vírgula decimal e sem separador de milhar, para o Excel em português ler como número
const csvNumber = (value) => (value === null ? '' : value.toFixed(2).replace('.', ','))

/** Transações do período que aparecem no relatório, da mais antiga para a mais recente. */
export function reportTransactions(transactions, categories, from, to) {
  const categoryById = new Map(categories.map((c) => [c.id, c]))
  return transactions
    .filter((t) => t.date >= from && t.date <= to && !categoryById.get(t.categoryId)?.isSystem)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => ({ ...t, categoryName: categoryById.get(t.categoryId)?.name ?? '' }))
}

/**
 * CSV do relatório por categoria: uma linha por transação do período.
 * UTF-8 com BOM e separador ";", para abrir certo no Excel em português.
 */
export function buildCategoryCsv(rows) {
  const lines = [
    csvLine(['Data', 'Descrição', 'Categoria', 'Tipo', 'Valor']),
    ...rows.map((t) =>
      csvLine([
        formatDate(t.date),
        t.description,
        t.categoryName,
        TYPE_LABEL[t.type],
        csvNumber(t.amount),
      ]),
    ),
  ]
  return BOM + lines.join('\r\n')
}

const INDICATORS = [
  { key: 'income', label: 'Receitas' },
  { key: 'expense', label: 'Despesas' },
  { key: 'result', label: 'Resultado' },
  { key: 'savingsRate', label: 'Taxa de poupança (%)' },
]

/** CSV da aba "Comparar": a tabela comparativa, um mês por coluna. */
export function buildComparisonCsv(rows) {
  const lines = [
    csvLine(['Indicador', ...rows.map((row) => formatMonth(row.month))]),
    ...INDICATORS.map((indicator) =>
      csvLine([indicator.label, ...rows.map((row) => csvNumber(row[indicator.key]))]),
    ),
  ]
  return BOM + lines.join('\r\n')
}

/** Faz o navegador baixar o conteúdo como arquivo. */
export function downloadFile(content, fileName, type) {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

// ---------- PDF ----------

/** Cores da marca lidas dos tokens, para o PDF seguir o tema. */
function brandColors() {
  const read = (name, fallback) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return {
    primary: rgb(read('--color-primary', '#4f46e5')),
    soft: rgb(read('--color-primary-soft', '#e0e7ff')),
    text: rgb(read('--color-text', '#18181b')),
    muted: rgb(read('--color-text-secondary', '#52525b')),
  }
}

async function createDocument(title, subtitle) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const colors = brandColors()
  const width = doc.internal.pageSize.getWidth()

  // Cabeçalho com a cor da marca
  doc.setFillColor(...colors.primary)
  doc.rect(0, 0, width, 64, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('Finova', 40, 40)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text(title, width - 40, 40, { align: 'right' })

  doc.setTextColor(...colors.muted)
  doc.setFontSize(10)
  doc.text(subtitle, 40, 88)

  const table = (head, body, options = {}) => {
    autoTable(doc, {
      head: [head],
      body,
      startY: (doc.lastAutoTable?.finalY ?? 96) + 18,
      margin: { left: 40, right: 40 },
      styles: { fontSize: 9, textColor: colors.text, cellPadding: 5 },
      headStyles: { fillColor: colors.primary, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: colors.soft },
      ...options,
    })
  }

  const sectionTitle = (text) => {
    const y = (doc.lastAutoTable?.finalY ?? 96) + 30
    doc.setTextColor(...colors.text)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.text(text, 40, y)
    doc.setFont('helvetica', 'normal')
    // A próxima tabela começa logo abaixo do título
    doc.lastAutoTable = { ...doc.lastAutoTable, finalY: y - 8 }
  }

  return { doc, table, sectionTitle }
}

// A fonte padrão do PDF não tem o sinal "−" (U+2212) nem o espaço não separável
const pdfText = (text) => text.replace(/\s/g, ' ').replace(/−/g, '-')
const money = (value) => pdfText(formatCurrency(value))
const right = { halign: 'right' }

/**
 * PDF do relatório por categoria: período, resumo, tabelas por categoria e lista das transações.
 * @returns {Promise<import('jspdf').jsPDF>}
 */
export async function buildCategoryPdf({ from, to, report, transactions }) {
  const { doc, table, sectionTitle } = await createDocument(
    'Relatório por categoria',
    `Período: ${formatDate(from)} a ${formatDate(to)} · sem aportes e resgates de metas`,
  )
  const { totals, expenses, incomes } = report

  table(
    ['Receitas', 'Despesas', 'Resultado'],
    [[money(totals.income), money(totals.expense), money(totals.result)]],
    {
      columnStyles: { 0: right, 1: right, 2: right },
    },
  )

  const categoryRows = (rows) =>
    rows.map((row) => [row.name, money(row.total), formatPercent(row.percent, 1), row.count])
  const categoryColumns = { 1: right, 2: right, 3: right }

  if (expenses.length > 0) {
    sectionTitle('Despesas por categoria')
    table(['Categoria', 'Total', '% do total', 'Transações'], categoryRows(expenses), {
      columnStyles: categoryColumns,
    })
  }
  if (incomes.length > 0) {
    sectionTitle('Receitas por categoria')
    table(['Categoria', 'Total', '% do total', 'Transações'], categoryRows(incomes), {
      columnStyles: categoryColumns,
    })
  }
  if (transactions.length > 0) {
    sectionTitle('Transações')
    table(
      ['Data', 'Descrição', 'Categoria', 'Tipo', 'Valor'],
      transactions.map((t) => [
        formatDate(t.date),
        t.description,
        t.categoryName,
        TYPE_LABEL[t.type],
        money(t.amount),
      ]),
      { columnStyles: { 4: right } },
    )
  }
  return doc
}

const describeVariation = (key, change) => {
  if (change === null || change === undefined) return ''
  if (key === 'savingsRate')
    return ` (${change > 0 ? '+' : ''}${change.toFixed(1).replace('.', ',')} p.p.)`
  if (change.absolute === 0) return ' (sem variação)'
  const sign = change.absolute > 0 ? '+' : '-'
  const percent =
    change.percent === null ? '' : `, ${sign}${formatPercent(Math.abs(change.percent), 1)}`
  return ` (${sign}${money(Math.abs(change.absolute))}${percent})`
}

/**
 * PDF da aba "Comparar": tabela comparativa e maiores despesas de cada mês.
 * @returns {Promise<import('jspdf').jsPDF>}
 */
export async function buildComparisonPdf(rows) {
  const { doc, table, sectionTitle } = await createDocument(
    'Comparação entre meses',
    `Meses: ${rows.map((row) => formatMonth(row.month)).join(', ')} · sem aportes e resgates de metas`,
  )

  table(
    ['Indicador', ...rows.map((row) => formatMonth(row.month))],
    INDICATORS.map((indicator) => [
      indicator.label.replace(' (%)', ''),
      ...rows.map((row) => {
        const value = row[indicator.key]
        const text =
          indicator.key === 'savingsRate'
            ? value === null
              ? '—'
              : pdfText(formatPercent(value, 1))
            : money(value)
        return text + describeVariation(indicator.key, row.variation?.[indicator.key])
      }),
    ]),
  )

  sectionTitle('Maiores despesas de cada mês')
  table(
    ['Mês', 'Categoria', 'Total'],
    rows.flatMap((row) =>
      row.topCategories.length === 0
        ? [[formatMonth(row.month), 'Sem despesas', '']]
        : row.topCategories.map((c) => [formatMonth(row.month), c.name, money(c.total)]),
    ),
    { columnStyles: { 2: right } },
  )
  return doc
}
