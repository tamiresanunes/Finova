import { execSync } from 'node:child_process'

/**
 * Roda uma vez antes dos testes de integração: confere que o banco é de teste,
 * aplica as migrações e grava as categorias padrão.
 */
export default function setup({ config }) {
  const url = config.env?.DATABASE_URL
  if (!url) {
    throw new Error(
      'Defina TEST_DATABASE_URL (no ambiente ou no arquivo .env.test) para rodar os testes de integração. ' +
        'Só os testes rápidos, sem banco: npm run test:unit',
    )
  }
  const database = new URL(url).pathname.slice(1)
  if (!/test/i.test(database)) {
    throw new Error(
      `O banco "${database}" não parece ser de teste. Os testes apagam os dados a cada teste; ` +
        'use um banco com "test" no nome (ex.: finova_test).',
    )
  }

  const env = { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: url }
  execSync('npx prisma migrate deploy', { env, stdio: 'pipe' })
  execSync('node prisma/seed.js', { env, stdio: 'pipe' })
}
