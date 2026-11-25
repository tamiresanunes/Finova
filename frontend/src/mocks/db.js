import { DEFAULT_CATEGORIES, SYSTEM_CATEGORIES } from './categories.js'
import { createSeed } from './seed.js'

// Banco simulado, salvo no localStorage. Só os serviços (src/services) acessam este arquivo.

const DB_KEY = 'finova:mock-db'
const OPTIONS_KEY = 'finova:mock-options'
const DB_VERSION = 1

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Sem armazenamento: as alterações valem só até recarregar a página
  }
}

export function saveDb(db) {
  write(DB_KEY, db)
}

/** Apaga tudo e volta aos dados iniciais (usuário de demonstração). */
export function resetMockData() {
  const db = { version: DB_VERSION, ...createSeed(new Date()) }
  saveDb(db)
  return db
}

export function loadDb() {
  const db = read(DB_KEY)
  return db?.version === DB_VERSION ? db : resetMockData()
}

/** Opções do mock. `failRequests: true` faz toda requisição falhar (para testar telas de erro). */
export function getMockOptions() {
  return { failRequests: false, ...read(OPTIONS_KEY) }
}

export function setMockFailure(failRequests) {
  write(OPTIONS_KEY, { failRequests })
}

/** Categorias visíveis para o usuário: padrão, do sistema e as criadas por ele. */
export const categoriesOf = (data) => [
  ...DEFAULT_CATEGORIES,
  ...SYSTEM_CATEGORIES,
  ...data.categories,
]

export const newId = () => crypto.randomUUID()

// No navegador, em desenvolvimento: finovaMock.reset() e finovaMock.setFailure(true) pelo console
if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.finovaMock = { reset: resetMockData, setFailure: setMockFailure }
}
