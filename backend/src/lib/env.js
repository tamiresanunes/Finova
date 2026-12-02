import 'dotenv/config'

// Configuração lida das variáveis de ambiente (arquivo .env no desenvolvimento).
export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3333),
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
}
