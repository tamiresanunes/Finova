/** Soma valores em reais sem erro de arredondamento (0,10 + 0,20 = 0,30). */
export const sumMoney = (values) =>
  values.reduce((cents, value) => cents + Math.round(value * 100), 0) / 100

/** Percentual de `part` sobre `total`; 0 quando o total é 0. */
export const percentOf = (part, total) => (total > 0 ? (part / total) * 100 : 0)
