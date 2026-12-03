import { afterAll, beforeEach } from 'vitest'
import { prisma } from '../../src/lib/prisma.js'

// Cada teste começa sem usuários. Apagar o usuário apaga em cascata tudo o que é dele
// (categorias próprias, transações, metas, aportes, orçamentos, contas e alertas dispensados);
// as categorias padrão continuam.
beforeEach(async () => {
  await prisma.user.deleteMany()
})

afterAll(async () => {
  await prisma.$disconnect()
})
