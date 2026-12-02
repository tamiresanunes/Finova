// Configuração do CLI do Prisma (migrate, seed, studio).
// Com este arquivo o Prisma não lê o .env sozinho: as variáveis vêm do mesmo env.js da API.
import { defineConfig } from 'prisma/config'
import './src/lib/env.js'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node prisma/seed.js',
  },
})
