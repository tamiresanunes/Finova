import cors from 'cors'
import express from 'express'
import { env } from './lib/env.js'
import { originMatcher } from './lib/origins.js'
import { errorHandler } from './middlewares/errorHandler.js'
import { notFound } from './middlewares/notFound.js'
import { routes } from './routes/index.js'

/**
 * Cria a aplicação Express sem subir o servidor: o server.js chama `listen`
 * localmente e a Vercel usa o app exportado direto.
 */
export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  // Só o frontend do Finova (e as prévias dele, se configuradas) pode chamar a API pelo navegador
  const isAllowed = originMatcher(env.frontendUrl)
  app.use(cors({ origin: (origin, callback) => callback(null, isAllowed(origin)) }))
  app.use(express.json())

  app.use('/api', routes)

  app.use(notFound)
  app.use(errorHandler)
  return app
}

export default createApp()
