/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    css: false,
    // Telas com gráficos carregam o Recharts no jsdom; 5 s (o padrão) é pouco com todos os testes em paralelo
    testTimeout: 15000,
  },
})
