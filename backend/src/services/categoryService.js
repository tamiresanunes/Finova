import { AppError } from '../lib/errors.js'
import { prisma } from '../lib/prisma.js'

/** Campos que saem na API (o userId fica de fora). */
const PUBLIC_FIELDS = {
  id: true,
  name: true,
  type: true,
  color: true,
  isDefault: true,
  isSystem: true,
}

// Padrão e do sistema (userId vazio) + as do próprio usuário
const visibleTo = (userId) => ({ OR: [{ userId: null }, { userId }] })

const byName = (a, b) => a.name.localeCompare(b.name, 'pt-BR')
const sameName = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0

const duplicated = () =>
  new AppError(409, 'CATEGORY_EXISTS', 'Já existe uma categoria com esse nome e tipo.', [
    { field: 'name', message: 'Já existe uma categoria com esse nome e tipo.' },
  ])

/** Lança 409 se o usuário já vê uma categoria com esse nome (sem diferenciar maiúsculas e acentos) e tipo. */
async function assertUniqueName(userId, { name, type }, currentId) {
  const sameType = await prisma.category.findMany({
    where: { ...visibleTo(userId), type, NOT: currentId ? { id: currentId } : undefined },
    select: { name: true },
  })
  if (sameType.some((category) => sameName(category.name, name))) throw duplicated()
}

/**
 * Categoria que o usuário pode alterar. De outro usuário ou inexistente → 404;
 * padrão ou do sistema → 403 (elas são iguais para todos).
 */
async function findEditable(userId, id) {
  const category = await prisma.category.findFirst({ where: { id, ...visibleTo(userId) } })
  if (!category) throw new AppError(404, 'NOT_FOUND', 'Categoria não encontrada.')
  if (category.isDefault || category.isSystem) {
    throw new AppError(403, 'FORBIDDEN', 'Categorias padrão não podem ser alteradas.')
  }
  return category
}

/** Erro do índice único (userId, name, type) quando dois pedidos iguais chegam juntos. */
const rethrowDuplicate = (error) => {
  throw error.code === 'P2002' ? duplicated() : error
}

/** GET /categories?type= — padrão, do sistema e do usuário, em ordem alfabética. */
export async function listCategories(userId, { type } = {}) {
  const categories = await prisma.category.findMany({
    where: { ...visibleTo(userId), ...(type ? { type } : {}) },
    select: PUBLIC_FIELDS,
  })
  return categories.sort(byName)
}

/** POST /categories */
export async function createCategory(userId, data) {
  await assertUniqueName(userId, data)
  return prisma.category
    .create({ data: { ...data, userId }, select: PUBLIC_FIELDS })
    .catch(rethrowDuplicate)
}

/** PUT /categories/:id — nome e cor; o tipo não muda. */
export async function updateCategory(userId, id, data) {
  const category = await findEditable(userId, id)
  await assertUniqueName(userId, { name: data.name, type: category.type }, id)
  return prisma.category
    .update({ where: { id }, data, select: PUBLIC_FIELDS })
    .catch(rethrowDuplicate)
}

/** DELETE /categories/:id — só se nenhuma transação, conta ou orçamento usar a categoria. */
export async function deleteCategory(userId, id) {
  await findEditable(userId, id)
  const where = { categoryId: id }
  const counts = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.bill.count({ where }),
    prisma.budget.count({ where }),
  ])
  const inUse = counts.reduce((sum, count) => sum + count, 0)
  if (inUse > 0) throw categoryInUse(inUse)
  // Se algo passar a usar a categoria entre a contagem e a exclusão, a chave estrangeira barra
  await prisma.category.delete({ where: { id } }).catch((error) => {
    throw error.code === 'P2003' ? categoryInUse() : error
  })
}

const categoryInUse = (count) =>
  new AppError(
    409,
    'CATEGORY_IN_USE',
    count
      ? `Esta categoria é usada em ${count} ${count === 1 ? 'item' : 'itens'}.`
      : 'Esta categoria está em uso.',
  )
