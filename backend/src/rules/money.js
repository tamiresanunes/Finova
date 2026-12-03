// Regras de valores, iguais às do frontend (src/utils/finance/money.js).

/** Valor do banco (Decimal, texto ou número; vazio = 0) → número em reais. */
export const toNumber = (value) => (value == null ? 0 : Number(value))

/** Soma valores em reais sem erro de arredondamento (0,10 + 0,20 = 0,30). */
export const sumMoney = (values) =>
  values.reduce((cents, value) => cents + Math.round(toNumber(value) * 100), 0) / 100

/** Percentual de `part` sobre `total`; 0 quando o total é 0. */
export const percentOf = (part, total) => (total > 0 ? (part / total) * 100 : 0)
