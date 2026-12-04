// Formatação de valores nas mensagens (alertas e insights), igual à do frontend (src/utils/format.js),
// para a API e a tela escreverem exatamente o mesmo texto.

// Negativos usam o sinal de menos tipográfico (U+2212), como no frontend
const MINUS = '−'
const withMinusSign = (text) => text.replace('-', MINUS)

const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** 1234.56 → "R$ 1.234,56" (com espaço não separável depois de "R$"). */
export function formatCurrency(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  return withMinusSign(currencyFormatter.format(Number(value)))
}

/** Texto para comparar sem diferenciar maiúsculas e acentos: "Salário" → "salario". */
export const normalizeText = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Percentual de 0 a 100: 45.6 → "46%". */
export function formatPercent(value, fractionDigits = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  const text = new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Number(value) / 100)
  return withMinusSign(text)
}
