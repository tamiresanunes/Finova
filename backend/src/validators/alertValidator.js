import { AppError } from '../lib/errors.js'

// "regra:item:AAAA-MM", como a chave que o GET /alerts devolve
const ALERT_KEY = /^[a-z-]+:[^:\s]+:\d{4}-(0[1-9]|1[0-2])$/
const MAX_KEY = 200

/** Chave do alerta no caminho de POST /alerts/:key/dismiss. */
export function validateAlertKey(key) {
  if (typeof key !== 'string' || key.length > MAX_KEY || !ALERT_KEY.test(key)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Alerta inválido.', [
      { field: 'key', message: 'Use a chave do alerta, no formato regra:item:AAAA-MM.' },
    ])
  }
  return key
}
