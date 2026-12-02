/**
 * Dados iniciais do banco.
 *
 *   npm run db:seed          → categorias padrão e "Metas/Reserva" (pode rodar quantas vezes quiser)
 *   npm run db:seed -- --demo → também recria o usuário de demonstração com 6 meses de dados
 *
 * As categorias e os dados de demonstração vêm do frontend, para os dois lados serem iguais.
 */
import '../src/lib/env.js'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { DEFAULT_CATEGORIES, SYSTEM_CATEGORIES } from '../../frontend/src/mocks/categories.js'
import { DEMO_USER, createSeed } from '../../frontend/src/mocks/seed.js'

const prisma = new PrismaClient()

// "AAAA-MM-DD" → Date à meia-noite UTC (colunas @db.Date guardam só o dia)
const day = (iso) => (iso ? new Date(`${iso}T00:00:00.000Z`) : null)

async function seedCategories() {
  for (const { id, name, type, color, isDefault, isSystem } of [
    ...DEFAULT_CATEGORIES,
    ...SYSTEM_CATEGORIES,
  ]) {
    const data = { name, type, color, isDefault, isSystem, userId: null }
    await prisma.category.upsert({ where: { id }, create: { id, ...data }, update: data })
  }
  console.log(
    `Categorias: ${DEFAULT_CATEGORIES.length} padrão + ${SYSTEM_CATEGORIES.length} do sistema`,
  )
}

async function seedDemoUser() {
  const { users, userData } = createSeed(new Date())
  const [demo] = users
  const data = userData[demo.id]

  // Recria do zero: apagar o usuário apaga em cascata tudo o que é dele
  await prisma.user.deleteMany({ where: { email: DEMO_USER.email } })

  await prisma.$transaction(async (tx) => {
    await tx.user.create({
      data: {
        id: demo.id,
        name: demo.name,
        email: demo.email,
        passwordHash: await bcrypt.hash(DEMO_USER.password, 10),
        createdAt: new Date(demo.createdAt),
      },
    })
    await tx.transaction.createMany({
      data: data.transactions.map((t) => ({
        id: t.id,
        userId: demo.id,
        categoryId: t.categoryId,
        type: t.type,
        amount: t.amount,
        description: t.description,
        date: day(t.date),
        createdAt: new Date(t.createdAt),
        updatedAt: new Date(t.updatedAt),
      })),
    })
    await tx.goal.createMany({
      data: data.goals.map((g) => ({
        id: g.id,
        userId: demo.id,
        name: g.name,
        targetAmount: g.targetAmount,
        deadline: day(g.deadline),
        createdAt: new Date(g.createdAt),
      })),
    })
    await tx.goalContribution.createMany({
      data: data.contributions.map((c) => ({
        id: c.id,
        goalId: c.goalId,
        amount: c.amount,
        date: day(c.date),
        source: c.source,
        transactionId: c.transactionId,
      })),
    })
    await tx.budget.createMany({
      data: data.budgets.map((b) => ({
        id: b.id,
        userId: demo.id,
        categoryId: b.categoryId,
        month: b.month,
        limit: b.limit,
      })),
    })
    await tx.bill.createMany({
      data: data.bills.map((b) => ({
        id: b.id,
        userId: demo.id,
        categoryId: b.categoryId,
        type: b.type,
        description: b.description,
        amount: b.amount,
        dueDate: day(b.dueDate),
        recurring: b.recurring,
        paidAt: day(b.paidAt),
        transactionId: b.transactionId,
      })),
    })
  })

  console.log(
    `Usuário de demonstração: ${DEMO_USER.email} / ${DEMO_USER.password} ` +
      `(${data.transactions.length} transações, ${data.goals.length} metas, ${data.bills.length} contas)`,
  )
}

try {
  await seedCategories()
  if (process.argv.includes('--demo')) await seedDemoUser()
} finally {
  await prisma.$disconnect()
}
