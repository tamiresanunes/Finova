import { AppError } from './errors.js'

/**
 * RN30.2: cada usuário só acessa os próprios dados.
 *
 * Busca o registro `id` do usuário `userId` na tabela `model` (ex.: `prisma.transaction`).
 * Se ele não existe ou é de outro usuário, responde 404 nos dois casos, para não revelar
 * que o registro existe. Os serviços usam isto antes de ler, editar ou excluir um registro;
 * as listagens filtram por `userId` direto no `where`.
 *
 * @param {{ findFirst: Function }} model
 * @param {string} id
 * @param {string} userId
 * @param {string} [message] Mensagem do 404, ex.: "Transação não encontrada."
 */
export async function findOwned(model, id, userId, message = 'Registro não encontrado.') {
  const record = await model.findFirst({ where: { id, userId } })
  if (!record) throw new AppError(404, 'NOT_FOUND', message)
  return record
}
