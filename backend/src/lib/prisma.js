import { PrismaClient } from '@prisma/client'

// Uma conexão só para toda a API (cada PrismaClient abre o próprio pool)
export const prisma = new PrismaClient()
