import app from './app.js'
import { env } from './lib/env.js'

app.listen(env.port, () => {
  console.log(`API do Finova rodando em http://localhost:${env.port}/api`)
})
