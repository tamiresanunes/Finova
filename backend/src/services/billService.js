import { AppError } from '../lib/errors.js'
import { findOwned } from '../lib/ownership.js'
import { prisma } from '../lib/prisma.js'
import {
  BILL_STATUS,
  TRANSACTION_TYPE_OF_BILL,
  calcBillStatus,
  daysUntilDue,
  nextDueDate,
} from '../rules/bills.js'
import { sumMoney, toNumber } from '../rules/money.js'
import { today } from '../rules/period.js'
import { toDateOnly, toTransactionDto } from './transactionService.js'

const toIsoDate = (date) => (date ? date.toISOString().slice(0, 10) : null)

/** Formato da API: a conta com o `status` e os `daysUntilDue` calculados na hora (rules/bills.js). */
function toBillDto(bill, currentDay = today()) {
  const dueDate = toIsoDate(bill.dueDate)
  const paidAt = toIsoDate(bill.paidAt)
  return {
    id: bill.id,
    type: bill.type,
    description: bill.description,
    amount: toNumber(bill.amount),
    dueDate,
    categoryId: bill.categoryId,
    recurring: bill.recurring,
    paidAt,
    transactionId: bill.transactionId,
    status: calcBillStatus({ paidAt, dueDate }, currentDay),
    daysUntilDue: daysUntilDue(dueDate, currentDay),
  }
}

const findBill = (userId, id) => findOwned(prisma.bill, id, userId, 'Conta não encontrada.')

/** Status calculado → where do banco (Vencida = sem pagamento e vencimento antes de hoje). */
function statusWhere(status, currentDay) {
  const day = toDateOnly(currentDay)
  return {
    [BILL_STATUS.PAID]: { paidAt: { not: null } },
    [BILL_STATUS.OVERDUE]: { paidAt: null, dueDate: { lt: day } },
    [BILL_STATUS.PENDING]: { paidAt: null, dueDate: { gte: day } },
  }[status]
}

/** A categoria precisa ser padrão ou do usuário e do tipo da conta (A pagar → despesa). */
async function assertCategory(userId, { categoryId, type }) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, isSystem: false, OR: [{ userId: null }, { userId }] },
  })
  const message = !category
    ? 'Categoria não encontrada.'
    : category.type !== TRANSACTION_TYPE_OF_BILL[type]
      ? 'Escolha uma categoria do mesmo tipo da conta.'
      : null
  if (message) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os campos destacados.', [
      { field: 'categoryId', message },
    ])
  }
}

/** GET /bills?type=&status= — RF27: filtros por tipo e status, pelo vencimento (RN27.1, RN27.2). */
export async function listBills(userId, { type, status }) {
  const currentDay = today()
  const bills = await prisma.bill.findMany({
    where: { userId, ...(type && { type }), ...(status && statusWhere(status, currentDay)) },
    orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
  })
  return bills.map((bill) => toBillDto(bill, currentDay))
}

/**
 * GET /bills/summary — os totais da tela de Contas: a pagar e a receber ainda não pagas
 * (vencidas incluídas) e o total vencido dos dois tipos. Somas feitas no banco.
 */
export async function getBillsSummary(userId) {
  const currentDay = today()
  const sum = (where) =>
    prisma.bill.aggregate({ where: { userId, ...where }, _sum: { amount: true } })
  const [toPay, toReceive, overdue] = await prisma.$transaction([
    sum({ type: 'PAGAR', paidAt: null }),
    sum({ type: 'RECEBER', paidAt: null }),
    sum(statusWhere(BILL_STATUS.OVERDUE, currentDay)),
  ])
  const total = (result) => sumMoney([result._sum.amount])
  return {
    toPayPending: total(toPay),
    toReceivePending: total(toReceive),
    overdue: total(overdue),
  }
}

/** POST /bills — RF25 */
export async function createBill(userId, { dueDate, ...data }) {
  await assertCategory(userId, data)
  const bill = await prisma.bill.create({
    data: { ...data, dueDate: toDateOnly(dueDate), userId },
  })
  return toBillDto(bill)
}

/** PUT /bills/:id — os mesmos campos do cadastro; o pagamento não muda aqui. */
export async function updateBill(userId, id, { dueDate, ...data }) {
  await findBill(userId, id)
  await assertCategory(userId, data)
  const bill = await prisma.bill.update({
    where: { id },
    data: { ...data, dueDate: toDateOnly(dueDate) },
  })
  return toBillDto(bill)
}

/** DELETE /bills/:id — a transação do pagamento, se houver, continua no extrato. */
export async function deleteBill(userId, id) {
  await findBill(userId, id)
  await prisma.bill.delete({ where: { id } })
}

const alreadyPaid = () => new AppError(409, 'BILL_ALREADY_PAID', 'Esta conta já foi paga.')

/**
 * POST /bills/:id/pay — RF26, numa única operação no banco:
 * cria a Saída (A pagar) ou Entrada (A receber) com o valor e a data do pagamento (RN26.1),
 * preenche `paidAt` e `transactionId` e, se a conta é recorrente, cria a do mês seguinte (RN25.3).
 * Se a do mês seguinte já existe (a conta foi paga, voltou para Pendente e é paga de novo),
 * ela é reaproveitada em vez de criar outra igual.
 * Conta já paga → 409, inclusive quando dois pedidos chegam juntos.
 */
export async function payBill(userId, id, { paidAt, amount }) {
  const bill = await findBill(userId, id)
  if (bill.paidAt) throw alreadyPaid()

  const paidDay = toDateOnly(paidAt)
  const nextDue = toDateOnly(nextDueDate(toIsoDate(bill.dueDate)))
  const existingNext = bill.recurring
    ? await prisma.bill.findFirst({
        where: {
          userId,
          type: bill.type,
          categoryId: bill.categoryId,
          description: bill.description,
          recurring: true,
          dueDate: nextDue,
        },
      })
    : null
  const [paid, createdNext] = await prisma
    .$transaction([
      // Só atualiza se ainda não foi paga: o segundo de dois pagamentos simultâneos não encontra a conta
      prisma.bill.update({
        where: { id, paidAt: null },
        data: {
          paidAt: paidDay,
          transaction: {
            create: {
              user: { connect: { id: userId } },
              category: { connect: { id: bill.categoryId } },
              type: TRANSACTION_TYPE_OF_BILL[bill.type],
              amount,
              description: bill.description,
              date: paidDay,
            },
          },
        },
        include: { transaction: true },
      }),
      ...(bill.recurring && !existingNext
        ? [
            prisma.bill.create({
              data: {
                userId,
                categoryId: bill.categoryId,
                type: bill.type,
                description: bill.description,
                amount: bill.amount,
                recurring: true,
                dueDate: nextDue,
              },
            }),
          ]
        : []),
    ])
    .catch((error) => {
      throw error.code === 'P2025' ? alreadyPaid() : error
    })

  const nextBill = existingNext ?? createdNext
  return {
    bill: toBillDto(paid),
    transaction: toTransactionDto(paid.transaction),
    nextBill: nextBill ? toBillDto(nextBill) : null,
  }
}
