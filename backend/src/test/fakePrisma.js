/**
 * Banco simulado em memória para os testes da API, com a parte do Prisma que os serviços usam:
 * where com igualdade, OR e NOT; select; e $transaction (lista ou função).
 * Os testes com o PostgreSQL de verdade entram na BE08.
 *
 * Uso (o vi.mock roda antes dos imports, por isso o vi.hoisted):
 *   const fake = vi.hoisted(() => ({ db: null }))
 *   vi.mock('./lib/prisma.js', async () => {
 *     const { createFakePrisma } = await import('./test/fakePrisma.js')
 *     fake.db = createFakePrisma(['transaction', 'category'])
 *     return { prisma: fake.db.prisma }
 *   })
 */
export function createFakePrisma(tables) {
  const data = Object.fromEntries(tables.map((name) => [name, []]))
  let nextId = 1

  const matches =
    (where = {}) =>
    (row) =>
      Object.entries(where).every(([key, value]) => {
        if (value === undefined) return true
        if (key === 'OR') return value.some((option) => matches(option)(row))
        if (key === 'NOT') return !matches(value)(row)
        if (value instanceof Date) return row[key]?.getTime?.() === value.getTime()
        return row[key] === value
      })
  const pick = (row, select) =>
    select ? Object.fromEntries(Object.keys(select).map((key) => [key, row[key]])) : { ...row }

  const model = (name) => ({
    findMany: async ({ where, select } = {}) =>
      data[name].filter(matches(where)).map((row) => pick(row, select)),
    findFirst: async ({ where, select } = {}) => {
      const row = data[name].find(matches(where))
      return row ? pick(row, select) : null
    },
    findUnique: async ({ where, select }) => {
      const row = data[name].find(matches(where))
      return row ? pick(row, select) : null
    },
    count: async ({ where } = {}) => data[name].filter(matches(where)).length,
    create: async ({ data: values, select }) => {
      const now = new Date()
      const row = { id: `${name}-${nextId++}`, createdAt: now, updatedAt: now, ...values }
      data[name].push(row)
      return pick(row, select)
    },
    update: async ({ where, data: values, select }) => {
      const row = data[name].find(matches(where))
      if (!row) throw Object.assign(new Error('Registro não encontrado'), { code: 'P2025' })
      Object.assign(row, values, { updatedAt: new Date() })
      return pick(row, select)
    },
    updateMany: async ({ where, data: values }) => {
      const rows = data[name].filter(matches(where))
      rows.forEach((row) => Object.assign(row, values))
      return { count: rows.length }
    },
    delete: async ({ where }) => {
      const row = data[name].find(matches(where))
      data[name] = data[name].filter((candidate) => candidate !== row)
      return row
    },
    deleteMany: async ({ where } = {}) => {
      const before = data[name].length
      data[name] = data[name].filter((row) => !matches(where)(row))
      return { count: before - data[name].length }
    },
  })

  const prisma = Object.fromEntries(tables.map((name) => [name, model(name)]))
  prisma.$transaction = async (work) =>
    typeof work === 'function' ? work(prisma) : Promise.all(work)

  return { data, prisma }
}
