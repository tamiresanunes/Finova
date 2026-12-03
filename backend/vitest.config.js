import fs from 'node:fs'
import { parseEnv } from 'node:util'
import { defineConfig } from 'vitest/config'

// Banco dos testes de integração: TEST_DATABASE_URL do ambiente (CI) ou do arquivo .env.test (local).
// Nunca o de desenvolvimento nem o de produção: o globalSetup recusa um banco sem "test" no nome.
const fileEnv = fs.existsSync('.env.test') ? parseEnv(fs.readFileSync('.env.test', 'utf8')) : {}
const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? fileEnv.TEST_DATABASE_URL ?? ''

export default defineConfig({
  test: {
    environment: 'node',
    // Valores fixos para os testes não dependerem do .env de quem roda
    env: {
      NODE_ENV: 'test',
      FRONTEND_URL: 'http://localhost:5173',
      JWT_SECRET: 'segredo-so-para-os-testes',
      JWT_EXPIRES_IN: '1d',
    },
    projects: [
      {
        // Rápidos, sem banco: o Prisma é trocado por um banco simulado em memória
        extends: true,
        test: { name: 'unit', include: ['src/**/*.test.js'] },
      },
      {
        // Contra o PostgreSQL de teste, com as migrações aplicadas e os dados limpos a cada teste
        extends: true,
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.test.js'],
          env: { DATABASE_URL: testDatabaseUrl, DATABASE_URL_UNPOOLED: testDatabaseUrl },
          globalSetup: ['tests/integration/globalSetup.js'],
          setupFiles: ['tests/integration/setup.js'],
          // Os arquivos usam o mesmo banco: um de cada vez
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
})
