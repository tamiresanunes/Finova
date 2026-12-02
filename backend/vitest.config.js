import { defineConfig } from 'vitest/config'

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
  },
})
