import { AppError } from '../lib/errors.js'
import { findOwned } from '../lib/ownership.js'
import { prisma } from '../lib/prisma.js'

// "AAAA-MM-DD" ↔ Date à meia-noite UTC (a coluna guarda só o dia)
export const toDateOnly = (iso) => new Date(`${iso}T00:00:00.000Z`)
const toIsoDate = (date) => date.toISOString().slice(0, 10)

/** Formato da API, igual ao do frontend: valor em número e data em "AAAA-MM-DD". */
export const toTransactionDto = (t) => ({
  id: t.id,
  type: t.type,
  amount: Number(t.amount),
  description: t.description,
  date: toIsoDate(t.date),
  categoryId: t.categoryId,
  createdAt: t.createdAt,
  updatedAt: t.updatedAt,
})

const invalidCategory = (message) =>
  new AppError(400, 'VALIDATION_ERROR', 'Verifique os campos destacados.', [
    { field: 'categoryId', message },
  ])

/**
 * A categoria precisa ser padrão ou do próprio usuário e ter o mesmo tipo da transação.
 * "Metas/Reserva" só vale para transações que já são de um aporte ou resgate (feitos pela tela de Metas).
 */
async function assertCategory(userId, { categoryId, type }, current) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, OR: [{ userId: null }, { userId }] },
  })
  if (!category) throw invalidCategory('Categoria não encontrada.')
  if (category.isSystem) {
    if (current?.categoryId !== category.id) {
      throw invalidCategory('Aportes e resgates são feitos pela tela de Metas.')
    }
    return
  }
  if (category.type !== type) {
    throw invalidCategory('Escolha uma categoria do mesmo tipo da transação.')
  }
}

const findTransaction = (userId, id) =>
  findOwned(prisma.transaction, id, userId, 'Transação não encontrada.')

/** GET /transactions/:id */
export async function getTransaction(userId, id) {
  return toTransactionDto(await findTransaction(userId, id))
}

/** POST /transactions — RF08 */
export async function createTransaction(userId, data) {
  await assertCategory(userId, data)
  const transaction = await prisma.transaction.create({
    data: { ...data, date: toDateOnly(data.date), userId },
  })
  return toTransactionDto(transaction)
}

/**
 * PUT /transactions/:id — RF09. Os cálculos usam o valor novo na hora (RN09.1).
 * Se a transação é de um aporte ou resgate, o aporte acompanha o valor e a data (RN28.4);
 * nesse caso o tipo e a categoria não mudam, para o resgate continuar negativo e a
 * transação continuar em "Metas/Reserva".
 */
export async function updateTransaction(userId, id, data) {
  const current = await findTransaction(userId, id)
  const contribution = await prisma.goalContribution.findUnique({ where: { transactionId: id } })
  if (contribution && (data.type !== current.type || data.categoryId !== current.categoryId)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os campos destacados.', [
      { field: 'type', message: 'Transação de meta: o tipo e a categoria não mudam.' },
    ])
  }
  await assertCategory(userId, data, current)

  const updated = await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.update({
      where: { id },
      data: { ...data, date: toDateOnly(data.date) },
    })
    if (contribution) {
      // Aporte = Saída do saldo (valor positivo); resgate = Entrada (valor negativo)
      await tx.goalContribution.update({
        where: { id: contribution.id },
        data: {
          amount: transaction.type === 'SAIDA' ? data.amount : -data.amount,
          date: transaction.date,
        },
      })
    }
    return transaction
  })
  return toTransactionDto(updated)
}

/**
 * DELETE /transactions/:id — RF22. Numa única operação: apaga o aporte ligado (RN22.3) e
 * devolve para Pendente a conta paga com ela (RN22.4).
 */
export async function deleteTransaction(userId, id) {
  await findTransaction(userId, id)
  await prisma.$transaction([
    prisma.goalContribution.deleteMany({ where: { transactionId: id } }),
    prisma.bill.updateMany({
      where: { transactionId: id, userId },
      data: { paidAt: null, transactionId: null },
    }),
    prisma.transaction.delete({ where: { id } }),
  ])
}
