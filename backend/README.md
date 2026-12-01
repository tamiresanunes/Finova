# Finova · Backend

API do Finova em Node.js + Express, em JavaScript. Todas as rotas ficam em `/api`.

## Como rodar

Requisitos: Node.js 20 ou mais recente.

```bash
cd backend
npm install
cp .env.example .env   # no PowerShell: Copy-Item .env.example .env
npm run dev
```

A API sobe em http://localhost:3333/api. Para conferir: `GET /api/health` responde `{ "status": "ok" }`.

## Comandos

| Comando          | O que faz                                        |
| ---------------- | ------------------------------------------------ |
| `npm run dev`    | Sobe a API e reinicia a cada alteração (nodemon) |
| `npm start`      | Sobe a API sem reiniciar (produção)              |
| `npm test`       | Roda os testes (Vitest + supertest)              |
| `npm run lint`   | Confere o código com o ESLint                    |
| `npm run format` | Formata o código com o Prettier                  |

## Variáveis de ambiente

Ficam no `.env` (nunca vai para o repositório); o modelo é o `.env.example`.

| Variável         | Para que serve                                      |
| ---------------- | --------------------------------------------------- |
| `DATABASE_URL`   | Endereço do PostgreSQL                              |
| `JWT_SECRET`     | Segredo que assina os tokens de login               |
| `JWT_EXPIRES_IN` | Validade do token (padrão `1d`)                     |
| `FRONTEND_URL`   | Único endereço que pode chamar a API pelo navegador |
| `PORT`           | Porta da API (padrão `3333`)                        |

## Organização

```
src/
├── app.js           # Cria a aplicação (middlewares e rotas), sem subir o servidor
├── server.js        # Sobe o servidor localmente; na Vercel o app.js é usado direto
├── routes/          # Caminhos de cada área, montados em /api
├── controllers/     # Recebem a requisição e devolvem a resposta
├── middlewares/     # Tratamento de erros, rota inexistente e, depois, autenticação
└── lib/             # Configuração (env) e a classe de erro da API
```

As próximas issues acrescentam `services/` (regras de acesso aos dados), `validators/` (validação das entradas) e `rules/` (cálculos financeiros, os mesmos do frontend).

## Formato dos erros

Todo erro responde no mesmo formato, com um código fixo para o frontend tratar:

```json
{ "error": { "code": "NOT_FOUND", "message": "Rota não encontrada: GET /api/x", "details": [] } }
```

- Erros esperados são lançados com `new AppError(status, code, message, details)`.
- Erros inesperados viram `500 INTERNAL_ERROR`, sem mostrar detalhes internos; o erro completo vai só para o log.
- JSON mal formado no corpo responde `400 INVALID_JSON`.
