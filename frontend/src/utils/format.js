// Formatação de valores para exibição (padrão brasileiro).

// Negativos usam o sinal de menos tipográfico (U+2212), o mesmo das listas de transações
const MINUS = '−'
const withMinusSign = (text) => text.replace('-', MINUS)

const currencyFormatters = new Map()

function getCurrencyFormatter(signDisplay) {
  if (!currencyFormatters.has(signDisplay)) {
    currencyFormatters.set(
      signDisplay,
      new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', signDisplay }),
    )
  }
  return currencyFormatters.get(signDisplay)
}

/**
 * Formata um número em reais: 1234.56 → "R$ 1.234,56".
 * O espaço depois de "R$" é um espaço não separável (U+00A0), como no padrão do Intl.
 *
 * @param {number|null|undefined} value
 * @param {{ signDisplay?: 'auto' | 'always' | 'exceptZero' | 'never' }} [options]
 *   Use `signDisplay: 'exceptZero'` para mostrar "+R$ 10,00" e "−R$ 10,00".
 * @returns {string} O valor formatado, ou "—" quando não há valor.
 */
export function formatCurrency(value, { signDisplay = 'auto' } = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  return withMinusSign(getCurrencyFormatter(signDisplay).format(Number(value)))
}

// Até 9.999.999.999,99 — evita perder precisão com números muito grandes
const MAX_MONEY_DIGITS = 12

/**
 * Converte o texto de um campo de valor em número, tratando os dígitos como centavos
 * (como nas maquininhas e apps de banco): "1", "12", "123" → 0,01 · 0,12 · 1,23.
 *
 * @param {string} text Texto digitado, com ou sem "R$", pontos e vírgula.
 * @returns {number|null} `null` quando não há dígitos ou o valor é zero.
 */
export function parseMoneyInput(text) {
  const digits = String(text).replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_MONEY_DIGITS)
  if (!digits) return null
  return Number(digits) / 100
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const ISO_DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Converte "AAAA-MM-DD", Date ou timestamp em Date local.
 * Datas sem horário são lidas no fuso local, para "2026-11-24" não virar 23/11.
 *
 * @param {string|number|Date} input
 * @returns {Date|null}
 */
export function toDate(input) {
  if (input === null || input === undefined || input === '') return null
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input
  if (typeof input === 'string') {
    const match = ISO_DATE_ONLY.exec(input)
    if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  const date = new Date(input)
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * Formata uma data no padrão brasileiro: "2026-11-24" → "24/11/2026".
 *
 * @param {string|number|Date} input
 * @returns {string} A data formatada, ou "—" quando a data é inválida.
 */
export function formatDate(input) {
  const date = toDate(input)
  return date ? dateFormatter.format(date) : '—'
}

/**
 * Formata um percentual (0 a 100): 45.6 → "46%".
 *
 * @param {number} value Percentual de 0 a 100 (pode passar de 100).
 * @param {number} [fractionDigits=0]
 * @returns {string}
 */
export function formatPercent(value, fractionDigits = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  const text = new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Number(value) / 100)
  return withMinusSign(text)
}

/**
 * Máscara de telefone enquanto o usuário digita: "11999990000" → "(11) 99999-0000".
 * Aceita fixo (10 dígitos) e celular (11 dígitos); o resto é ignorado.
 * @param {string} text
 */
export function formatPhone(text) {
  const digits = String(text).replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 2) return digits.length ? `(${digits}` : ''
  const split = digits.length === 11 ? 7 : 6
  const local = digits.slice(2)
  const rest = digits.slice(split)
  return `(${digits.slice(0, 2)}) ${rest ? `${digits.slice(2, split)}-${rest}` : local}`
}

/**
 * Texto para comparar em buscas, sem diferenciar maiúsculas e acentos: "Salário" → "salario".
 * @param {string} text
 */
export const normalizeText = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
