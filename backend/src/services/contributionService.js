import { AppError } from '../lib/errors.js'
import { prisma } from '../lib/prisma.js'
import { toNumber } from '../rules/money.js'
import { accumulatedByGoal, findGoal } from './goalService.js'
import { toDateOnly } from './transactionService.js'

// Categoria do sistema usada por aportes e resgates do saldo (criada pelo seed)
export const GOALS_CATEGORY_ID = 'cat-metas-reserva'

/** Formato da API, igual ao do frontend: valor em número (negativo = resgate) e data "AAAA-MM-DD". */
const toContributionDto = (c) => ({
  id: c.id,
  goalId: c.goalId,
  amount: toNumber(c.amount),
  date: c.date.toISOString().slice(0, 10),
  source: c.source,
  transactionId: c.transactionId,
  createdAt: c.createdAt,
})

/** GET /goals/:id/contributions — histórico, do mais recente para o mais antigo. */
export async function listContributions(userId, goalId) {
  await findGoal(userId, goalId)
  const contributions = await prisma.goalContribution.findMany({
    where: { goalId },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
  })
  return contributions.map(toContributionDto)
}

/**
 * POST /goals/:id/contributions — RF28.
 * - Aporte guarda valor positivo; resgate, negativo (RN28.3), e não pode passar do acumulado.
 * - Origem MANUAL só registra na meta (RN28.2); TRANSACAO cria, na mesma operação, uma Saída
 *   (aporte) ou Entrada (resgate) em "Metas/Reserva", e o saldo muda junto (RN28.2, RN28.3).
 * - A meta fica Concluída quando o acumulado chega ao alvo (RN28.5): o status é calculado na hora.
 */
export async function addContribution(userId, goalId, { kind, amount, date, source }) {
  const goal = await findGoal(userId, goalId)
  const isWithdrawal = kind === 'RESGATE'

  if (isWithdrawal) {
    const accumulated = (await accumulatedByGoal([goalId])).get(goalId) ?? 0
    if (amount > accumulated) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os campos destacados.', [
        { field: 'amount', message: 'O resgate não pode passar do valor acumulado.' },
      ])
    }
  }

  const day = toDateOnly(date)
  const contribution = await prisma.goalContribution.create({
    data: {
      goal: { connect: { id: goalId } },
      amount: isWithdrawal ? -amount : amount,
      date: day,
      source,
      ...(source === 'TRANSACAO' && {
        transaction: {
          create: {
            user: { connect: { id: userId } },
            category: { connect: { id: GOALS_CATEGORY_ID } },
            type: isWithdrawal ? 'ENTRADA' : 'SAIDA',
            amount,
            description: `${isWithdrawal ? 'Resgate' : 'Aporte'}: ${goal.name}`,
            date: day,
          },
        },
      }),
    },
  })
  return toContributionDto(contribution)
}

/**
 * DELETE /goals/:id/contributions/:contributionId — exclui o aporte e, se ele veio do saldo,
 * a transação ligada, numa única operação; o saldo volta ao que era.
 */
export async function deleteContribution(userId, goalId, contributionId) {
  await findGoal(userId, goalId)
  const contribution = await prisma.goalContribution.findFirst({
    where: { id: contributionId, goalId },
  })
  if (!contribution) throw new AppError(404, 'NOT_FOUND', 'Aporte não encontrado.')

  await prisma.$transaction([
    prisma.goalContribution.delete({ where: { id: contributionId } }),
    ...(contribution.transactionId
      ? [prisma.transaction.delete({ where: { id: contribution.transactionId } })]
      : []),
  ])
}
