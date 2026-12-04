import { AppError } from '../lib/errors.js'
import { findOwned } from '../lib/ownership.js'
import { prisma } from '../lib/prisma.js'
import { sumMoney, toNumber } from '../rules/money.js'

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

/** Filtros da listagem → where do Prisma. Sempre do usuário logado (RN30.2). */
function listWhere(userId, filters) {
  const { from, to, type, categoryIds, minAmount, maxAmount, q } = filters
  return {
    userId,
    ...(type && { type }),
    ...(categoryIds && { categoryId: { in: categoryIds } }),
    ...((from || to) && {
      date: { ...(from && { gte: toDateOnly(from) }), ...(to && { lte: toDateOnly(to) }) },
    }),
    ...((minAmount !== undefined || maxAmount !== undefined) && {
      amount: {
        ...(minAmount !== undefined && { gte: minAmount }),
        ...(maxAmount !== undefined && { lte: maxAmount }),
      },
    }),
    // RN12.1: busca na descrição sem diferenciar maiúsculas
    ...(q && { description: { contains: q, mode: 'insensitive' } }),
  }
}

/** RN13.1 a RN13.3 + desempate pela criação e pelo id, para a paginação não repetir itens. */
function listOrder({ sortBy, order }) {
  const main = {
    date: { date: order },
    amount: { amount: order },
    category: { category: { name: order } },
  }[sortBy]
  return [main, { createdAt: order }, { id: order }]
}

/**
 * GET /transactions — RF10 a RF13: filtros, busca, ordenação e paginação.
 * Cada item traz o nome e a cor da categoria. `meta.totals` soma todas as transações do filtro
 * (não só as da página), para os totais acima da tabela.
 * @returns {Promise<{
 *   data: object[],
 *   meta: { page: number, pageSize: number, total: number,
 *     totals: { income: number, expense: number, balance: number } },
 * }>}
 */
export async function listTransactions(userId, query) {
  const { page, pageSize } = query
  const where = listWhere(userId, query)
  const [items, total, sums] = await prisma.$transaction([
    prisma.transaction.findMany({
      where,
      orderBy: listOrder(query),
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { category: { select: { name: true, color: true } } },
    }),
    prisma.transaction.count({ where }),
    prisma.transaction.groupBy({ by: ['type'], where, _sum: { amount: true } }),
  ])
  const sumOf = (type) => toNumber(sums.find((s) => s.type === type)?._sum.amount)
  const income = sumOf('ENTRADA')
  const expense = sumOf('SAIDA')
  return {
    data: items.map((t) => ({ ...toTransactionDto(t), category: t.category })),
    meta: {
      page,
      pageSize,
      total,
      totals: { income, expense, balance: sumMoney([income, -expense]) },
    },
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

  // Em lote (e não com $transaction(async tx => ...)): é uma única operação no banco do mesmo
  // jeito, mas sem o limite de 5 s das transações interativas, que a latência da rede pode passar
  const date = toDateOnly(data.date)
  const [updated] = await prisma.$transaction([
    prisma.transaction.update({ where: { id }, data: { ...data, date } }),
    ...(contribution
      ? [
          prisma.goalContribution.update({
            where: { id: contribution.id },
            // Aporte = Saída do saldo (valor positivo); resgate = Entrada (valor negativo)
            data: { amount: data.type === 'SAIDA' ? data.amount : -data.amount, date },
          }),
        ]
      : []),
  ])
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
