import dotenv from 'dotenv'

// Lê o .env.local (gerado pelo CLI do Neon) e depois o .env; o primeiro arquivo que define
// uma variável vence. Variáveis já definidas no ambiente (CI, Vercel) não são trocadas.
dotenv.config({ path: ['.env.local', '.env'], quiet: true })

// Configuração lida das variáveis de ambiente.
export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3333),
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
}
