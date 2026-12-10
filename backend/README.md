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

No `.env`, troque o `JWT_SECRET` por um texto longo e aleatório. Para gerar um: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

A API sobe em http://localhost:3333/api. Para conferir: `GET /api/health` responde `{ "status": "ok" }`.

## Banco de dados

A API usa PostgreSQL com [Prisma](https://www.prisma.io). São duas variáveis: `DATABASE_URL` (usada pela API; no Neon, a conexão com pooler) e `DATABASE_URL_UNPOOLED` (conexão direta, usada nas migrações). Escolha uma das opções:

- **Neon (o projeto usa este):** na pasta `backend`, rode `npx neon@9.11.2 init` e `npx neon@9.11.2 deploy`. O CLI grava as duas variáveis no `.env.local`, que a API e o Prisma leem antes do `.env`.
- **Outro PostgreSQL na nuvem** (Supabase, por exemplo): copie a _connection string_ para as duas variáveis no `.env`.
- **Local com Docker:** `docker compose up -d` sobe o banco em `localhost:5432` (o `.env.example` já aponta para ele) e um banco de teste em `localhost:5433`.

> **Erro P1001 ("Can't reach database server") com o Neon:** se a rede não tiver IPv6 funcionando, o Prisma tenta o endereço IPv6 do Neon e não conecta. Faça o Windows preferir IPv4 ou use uma rede com IPv6.

Depois, crie as tabelas e os dados iniciais:

```bash
npm run db:deploy             # aplica as migrações
npm run db:seed               # categorias padrão e "Metas/Reserva"
npm run db:seed -- --demo     # opcional: usuário demo@finova.app / finova123 com 6 meses de dados
```

O modelo fica em `prisma/schema.prisma`. Ao mudar o modelo, rode `npm run db:migrate` para criar a migração nova.

## Comandos

| Comando                    | O que faz                                           |
| -------------------------- | --------------------------------------------------- |
| `npm run dev`              | Sobe a API e reinicia a cada alteração (nodemon)    |
| `npm start`                | Sobe a API sem reiniciar (produção)                 |
| `npm run db:migrate`       | Cria e aplica uma migração depois de mudar o modelo |
| `npm run db:deploy`        | Aplica as migrações pendentes                       |
| `npm run db:seed`          | Grava os dados iniciais                             |
| `npm run db:studio`        | Abre o Prisma Studio para ver os dados              |
| `npm test`                 | Roda todos os testes (unitários e de integração)    |
| `npm run test:unit`        | Só os testes rápidos, sem banco                     |
| `npm run test:integration` | Só os testes com o PostgreSQL de teste              |
| `npm run lint`             | Confere o código com o ESLint                       |
| `npm run format`           | Formata o código com o Prettier                     |

## Variáveis de ambiente

Ficam no `.env.local` (gerado pelo CLI do Neon) ou no `.env`. Nenhum dos dois vai para o repositório; o modelo é o `.env.example`.

| Variável                | Para que serve                                  |
| ----------------------- | ----------------------------------------------- |
| `DATABASE_URL`          | Endereço do PostgreSQL usado pela API           |
| `DATABASE_URL_UNPOOLED` | Conexão direta, usada nas migrações             |
| `JWT_SECRET`            | Segredo que assina os tokens de login           |
| `JWT_EXPIRES_IN`        | Validade do token (padrão `1d`)                 |
| `FRONTEND_URL`          | Endereços que podem chamar a API pelo navegador |
| `PORT`                  | Porta da API (padrão `3333`)                    |
| `TEST_DATABASE_URL`     | Banco dos testes de integração (no `.env.test`) |

O `FRONTEND_URL` aceita vários endereços separados por vírgula, e um `*` vale um trecho do endereço sem pontos (para as prévias da Vercel). Qualquer outra origem fica sem o cabeçalho de CORS.

## Publicação na Vercel

A API e o frontend são dois projetos na Vercel ligados ao mesmo repositório, um com a pasta raiz `backend` e o outro com `frontend`.

- `api/index.js` é a função serverless: exporta o app do Express, e o `vercel.json` manda todas as rotas para ela. Só a pasta `public` (com um `robots.txt`) é servida como arquivo estático.
- No build, o `npm install` roda o `prisma generate` e o `npm run vercel-build` aplica as migrações pendentes (`prisma migrate deploy`).
- Os segredos ficam só nas variáveis de ambiente da Vercel, nunca no repositório.

| Variável                | Production                          | Preview                                           |
| ----------------------- | ----------------------------------- | ------------------------------------------------- |
| `DATABASE_URL`          | Banco principal do Neon, com pooler | Branch do Neon só para as prévias, com pooler     |
| `DATABASE_URL_UNPOOLED` | Mesmo banco, conexão direta         | Mesma branch, conexão direta                      |
| `JWT_SECRET`            | Texto longo e aleatório             | Outro texto longo e aleatório                     |
| `JWT_EXPIRES_IN`        | `1d`                                | `1d`                                              |
| `FRONTEND_URL`          | Endereço de produção do frontend    | `https://<projeto-frontend>-*-<conta>.vercel.app` |

As prévias usam outra branch do Neon (`preview`) para que as migrações de um PR não mexam no banco de produção. A proteção "Vercel Authentication" fica desligada no projeto da API, para que as prévias do frontend consigam chamá-la pelo navegador; os dados continuam protegidos pelo login da própria API. Depois do primeiro deploy, as categorias padrão entram uma vez com `npm run db:seed` apontando para o banco de produção (sem `--demo`, que cria o usuário de demonstração).

Para conferir: `GET <api>/api/health` responde `{ "status": "ok" }`, e o frontend publicado consegue cadastrar, entrar e criar uma transação.

## Organização

```
src/
├── app.js           # Cria a aplicação (middlewares e rotas), sem subir o servidor
├── server.js        # Sobe o servidor localmente; na Vercel o app.js é usado direto
├── routes/          # Caminhos de cada área, montados em /api
├── controllers/     # Recebem a requisição e devolvem a resposta
├── validators/      # Conferem e limpam os dados recebidos (400 com o erro de cada campo)
├── services/        # Regras de negócio e acesso ao banco
├── rules/           # Cálculos puros, os mesmos do frontend (valores, meses e, depois, metas e alertas)
├── middlewares/     # Login obrigatório (requireAuth), rota inexistente e tratamento de erros
├── lib/             # Configuração (env), banco (prisma), token JWT e a classe de erro
├── test/            # Banco simulado em memória para os testes unitários
└── *.test.js        # Testes unitários de cada área
tests/integration/   # Testes com o PostgreSQL de teste (setup, limpeza e funções de apoio)
prisma/
├── schema.prisma    # Tabelas, relações e índices
├── migrations/      # Histórico de mudanças do banco
└── seed.js          # Dados iniciais (usa as mesmas categorias e dados de demonstração do frontend)
prisma.config.js     # Configuração do CLI do Prisma (lê as variáveis pelo mesmo env.js da API)
neon.ts              # Configuração do projeto no Neon (usada pelo CLI do Neon)
```

## Testes

São dois grupos, configurados no `vitest.config.js`:

- **Unitários** (`src/**/*.test.js`, `npm run test:unit`): rápidos e sem banco. O Prisma é trocado por um banco simulado em memória (`src/test/fakePrisma.js`).
- **Integração** (`tests/integration/`, `npm run test:integration`): chamam a API de verdade contra um **PostgreSQL só de testes**.
  - Antes de começar, aplicam as migrações e gravam as categorias padrão nesse banco.
  - Antes de cada teste, apagam todos os usuários (e, em cascata, tudo o que é deles).
  - Os arquivos rodam um de cada vez, porque usam o mesmo banco.

O banco de teste vem de `TEST_DATABASE_URL` (no ambiente ou no arquivo `.env.test`, que não vai para o repositório):

```bash
# backend/.env.test
TEST_DATABASE_URL="postgresql://usuario:senha@host/finova_test?sslmode=require"
```

**Os testes nunca usam o banco de desenvolvimento nem o de produção:** sem `TEST_DATABASE_URL` eles nem começam, e um banco sem "test" no nome é recusado. No Neon, o banco `finova_test` fica no mesmo projeto do de desenvolvimento; com Docker, é o serviço `db-test` (porta 5433).

Funções de apoio (`tests/integration/helpers.js`): `createTestUser()` cria um usuário pela API e devolve `{ user, token, api }`, em que `api` já manda o token em toda chamada; `day('AAAA-MM-DD')` dá a data como o banco guarda.

**CI:** o GitHub Actions (`.github/workflows/ci.yml`) roda `lint` e `test` do backend, com um PostgreSQL como serviço, e `lint`, `test` e `build` do frontend, a cada push e pull request para a `main` e a `develop`.

## Rotas

| Rota                           | Login | O que faz                                                                                                                                        |
| ------------------------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/health`              | —     | Responde `{ "status": "ok" }`                                                                                                                    |
| `POST /api/auth/register`      | —     | Cria a conta (`name`, `email`, `password`) → `201 { user, token }`                                                                               |
| `POST /api/auth/login`         | —     | Entra (`email`, `password`) → `200 { user, token }`                                                                                              |
| `GET /api/auth/me`             | Sim   | Dados do usuário logado → `200 { user }`                                                                                                         |
| `PUT /api/auth/me`             | Sim   | Edita o perfil (`name`, `email`, `phone` e `city` opcionais) → `200 { user }`; e-mail de outra conta → `409`                                     |
| `PUT /api/auth/password`       | Sim   | Troca a senha (`currentPassword`, `newPassword` com 8 ou mais caracteres) → `204`; senha atual errada → `400` no campo `currentPassword`         |
| `GET /api/categories?type=`    | Sim   | Categorias padrão, do sistema e do usuário, em ordem alfabética → `200 [...]`. `type` (`ENTRADA`/`SAIDA`) filtra e deixa "Metas/Reserva" de fora |
| `POST /api/categories`         | Sim   | Cria (`name`, `type`, `color` em `#RRGGBB`) → `201`                                                                                              |
| `PUT /api/categories/:id`      | Sim   | Muda nome e cor; o tipo não muda → `200`                                                                                                         |
| `DELETE /api/categories/:id`   | Sim   | Exclui → `204`                                                                                                                                   |
| `GET /api/transactions`        | Sim   | Lista com filtros, busca, ordenação e paginação → `200 { data, meta }` (veja abaixo)                                                             |
| `POST /api/transactions`       | Sim   | Cria (`type`, `amount`, `description`, `date` em `AAAA-MM-DD`, `categoryId`) → `201`                                                             |
| `GET /api/transactions/:id`    | Sim   | Uma transação → `200`                                                                                                                            |
| `PUT /api/transactions/:id`    | Sim   | Edita (mesmos campos) → `200`                                                                                                                    |
| `DELETE /api/transactions/:id` | Sim   | Exclui → `204`                                                                                                                                   |
| `GET /api/dashboard/*`         | Sim   | Resumo, evolução, gastos por categoria e últimas transações (veja abaixo)                                                                        |
| `/api/goals`                   | Sim   | Metas com progresso e status (veja abaixo)                                                                                                       |
| `/api/budgets`                 | Sim   | Orçamento mensal por categoria (veja abaixo)                                                                                                     |
| `/api/bills`                   | Sim   | Contas a pagar e a receber (veja abaixo)                                                                                                         |
| `/api/alerts`                  | Sim   | Alertas ativos e dispensar (veja abaixo)                                                                                                         |
| `/api/reports`                 | Sim   | Relatório por categoria e comparação entre meses (veja abaixo)                                                                                   |
| `/api/insights`                | Sim   | Insights do mês (veja abaixo)                                                                                                                    |
| `/api/settings`                | Sim   | Preferências da tela de Configurações (veja abaixo)                                                                                              |

Rotas com login exigem o cabeçalho `Authorization: Bearer <token>`. O token vale por `JWT_EXPIRES_IN` (padrão 1 dia).

| Situação                               | Resposta                                                  |
| -------------------------------------- | --------------------------------------------------------- |
| Campo inválido no cadastro ou no login | `400 VALIDATION_ERROR`, com o erro de cada campo          |
| E-mail já cadastrado                   | `409 EMAIL_IN_USE`                                        |
| E-mail ou senha errados                | `401 INVALID_CREDENTIALS` (mesma mensagem nos dois casos) |
| Sem token ou token inválido            | `401 INVALID_TOKEN`                                       |
| Token expirado                         | `401 TOKEN_EXPIRED` (o frontend volta ao login)           |

O e-mail é guardado em minúsculas e sem espaços, e a senha com bcrypt (custo 10). O hash da senha nunca aparece nas respostas.

**Categorias:**

| Situação                                                                               | Resposta                                                                                   |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Nome repetido no mesmo tipo (sem diferenciar maiúsculas e acentos, contando as padrão) | `409 CATEGORY_EXISTS`                                                                      |
| Editar ou excluir categoria padrão ou "Metas/Reserva"                                  | `403 FORBIDDEN`                                                                            |
| Excluir categoria usada em transações, contas ou orçamentos                            | `409 CATEGORY_IN_USE`, com a quantidade na mensagem ("Esta categoria é usada em 3 itens.") |
| Categoria de outro usuário                                                             | `404 NOT_FOUND`                                                                            |

**Transações:**

- Resposta no mesmo formato do frontend: `{ id, type, amount, description, date, categoryId, createdAt, updatedAt }`, com `amount` em número (sempre positivo, arredondado para centavos) e `date` em `AAAA-MM-DD`.
- O valor precisa ser maior que zero, e a data precisa existir no calendário.
- A categoria tem que ser padrão ou do próprio usuário e ter o mesmo tipo da transação; se não for, `400`.
- "Metas/Reserva" não aceita transações novas: aportes e resgates são feitos pela tela de Metas.
- **Transação de um aporte ou resgate:** ao editar, o aporte acompanha o valor e a data (RN28.4); o resgate continua negativo. O tipo e a categoria dela não mudam (`400`).
- **Excluir** apaga o aporte ligado (RN22.3) e devolve para Pendente a conta paga com ela (RN22.4), tudo numa única operação no banco.
- Transação de outro usuário → `404`.

**Listagem (`GET /api/transactions`):** todos os parâmetros são opcionais.

| Parâmetro                | O que faz                                                                    |
| ------------------------ | ---------------------------------------------------------------------------- |
| `from`, `to`             | Período, em `AAAA-MM-DD` (os dois dias entram)                               |
| `type`                   | `ENTRADA` ou `SAIDA`                                                         |
| `categoryIds`            | Uma ou mais categorias: `?categoryIds=a,b` ou `?categoryIds=a&categoryIds=b` |
| `minAmount`, `maxAmount` | Faixa de valores                                                             |
| `q`                      | Busca na descrição, sem diferenciar maiúsculas                               |
| `sortBy`, `order`        | `date` (padrão), `amount` ou `category` (nome); `desc` (padrão) ou `asc`     |
| `page`, `pageSize`       | Página (padrão 1) e itens por página (padrão 20, máximo 100)                 |

A resposta é `{ data: [...], meta: { page, pageSize, total, totals } }`, e cada item traz `category: { name, color }`. `totals` (`{ income, expense, balance }`) soma todas as transações do filtro, não só as da página, para os totais acima da tabela. Empates na ordenação são desfeitos pela data de criação, para a paginação não repetir nem pular itens. Parâmetro inválido (data ruim, período invertido, mínimo maior que o máximo, `sortBy` desconhecido, `pageSize` acima de 100) → `400` com o erro de cada um.

**Dashboard:** as somas são feitas pelo banco, na hora da consulta, sem carregar as transações (RN01.3). Sem `month`, as rotas usam o mês atual no fuso do Brasil. Aportes e resgates de metas entram no saldo e nos totais, porque mexem no dinheiro (mesma regra do frontend). Mês ou parâmetro inválido → `400`.

| Rota                                             | Resposta                                                                                                                                                                                             |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/dashboard/summary?month=`              | `{ month, balance, monthIncome, monthExpense }`: saldo de todos os meses (RN01.1, RN01.2) e receitas e despesas só do mês (RN02.1, RN02.2)                                                           |
| `GET /api/dashboard/evolution?from=&to=`         | `[{ month, income, expense, balance }]`, um item por mês, com zeros nos meses sem transações e o saldo acumulado contando tudo o que veio antes (RN03.1, RN03.2). Padrão: os últimos 6 meses; até 24 |
| `GET /api/dashboard/expenses-by-category?month=` | `[{ categoryId, name, color, total, percent }]`, do maior para o menor: só despesas, sem "Metas/Reserva" (RN04.1 a RN04.3); `percent` sobre o total dessas despesas                                  |
| `GET /api/dashboard/recent?limit=`               | As transações mais recentes, de qualquer mês, no formato da listagem (RN05.1, RN05.2). Padrão 5, máximo 20                                                                                           |

**Metas:**

| Rota                                                  | Resultado                                                                                                |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `GET /api/goals?status=`                              | `active` (as não concluídas, que o Dashboard pede), `completed` ou `all` (padrão), ordenadas pelo prazo  |
| `POST /api/goals`                                     | Cria (`name`, `targetAmount`, `deadline`, `initialAmount` opcional) → `201`                              |
| `GET /api/goals/:id`                                  | Uma meta → `200`                                                                                         |
| `PUT /api/goals/:id`                                  | Edita nome, valor alvo e prazo → `200`                                                                   |
| `DELETE /api/goals/:id`                               | Exclui → `204`                                                                                           |
| `GET /api/goals/:id/contributions`                    | Histórico de aportes e resgates, do mais recente para o mais antigo → `200`                              |
| `POST /api/goals/:id/contributions`                   | Aporte ou resgate (`kind`: `APORTE`/`RESGATE`, `amount`, `date`, `source`: `MANUAL`/`TRANSACAO`) → `201` |
| `DELETE /api/goals/:id/contributions/:contributionId` | Exclui o aporte e a transação ligada, se houver → `204`                                                  |

- Cada meta vem com os valores calculados na hora (`src/rules/goals.js`, as mesmas regras do frontend):
  - `accumulated`: soma dos aportes, com os resgates negativos (RN28.1);
  - `progressPercent`: acumulado ÷ alvo, de 0 a 100 (RN06.1, RN15.1);
  - `remaining`: quanto falta para o alvo;
  - `expectedProgressPercent`: o progresso esperado para hoje (tempo decorrido ÷ tempo total);
  - `status`: `CONCLUIDA` (chegou ao alvo), `ATRASADA` (o prazo passou, ou o progresso está mais de 10 p.p. abaixo do esperado) ou `EM_DIA` (RN16.1, RN16.2).
- Nome, valor alvo (> 0) e prazo são obrigatórios (RN14.1, RN14.2). Ao criar, o prazo não pode estar no passado (no fuso do Brasil); ao editar, pode.
- `initialAmount` (de 0 ao valor alvo) vira um aporte manual de hoje, na mesma operação, sem criar transação.
- Excluir a meta apaga os aportes, mas as transações deles continuam no extrato (decisão 7).
- Meta de outro usuário → `404`.

**Aportes e resgates (RF28):**

- O aporte guarda o valor positivo e o resgate, negativo (RN28.3). O acumulado é a soma deles (RN28.1).
- **Origem `MANUAL`:** só registra na meta; o saldo não muda (RN28.2).
- **Origem `TRANSACAO` (do saldo):** cria, na mesma operação, uma transação em "Metas/Reserva": Saída "Aporte: <meta>", e o saldo diminui; ou Entrada "Resgate: <meta>", e o saldo aumenta (RN28.2, RN28.3).
- Resgate maior que o acumulado → `400`.
- A meta fica `CONCLUIDA` quando o acumulado chega ao alvo (RN28.5).
- Excluir o aporte exclui também a transação ligada, numa única operação. Editar ou excluir essa transação pela API de transações atualiza ou apaga o aporte (RN28.4).
- Aporte de outra meta ou inexistente → `404`.

**Orçamento mensal (RF23, RF24):**

| Rota                                     | Resultado                                                                                    |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| `GET /api/budgets?month=AAAA-MM`         | Uso do orçamento do mês (padrão: mês atual) → `200`                                          |
| `PUT /api/budgets/:month`                | Salva todos os limites do mês de uma vez: `{ items: [{ categoryId, limit }] }` → `200`       |
| `POST /api/budgets/:month/copy-previous` | Troca os limites do mês pelos do mês anterior → `200`; sem orçamento no mês anterior → `404` |

- Resposta das três: `{ month, items: [{ category, limit, spent, percent, status }], totals: { limit, spent, remaining, percent }, unbudgeted: [{ category, spent }] }`, com `category: { id, name, color }` (RN24.1 a RN24.3).
- `spent` é a soma das despesas do mês na categoria, feita pelo banco, sem "Metas/Reserva". `unbudgeted` traz as categorias com gasto e sem limite, do maior gasto para o menor.
- `status` (RN24.2, comparando em centavos): `DENTRO` (abaixo de 80%), `PROXIMO` (de 80% a 100%) ou `ESTOURADO` (acima de 100%).
- O `PUT` cria, atualiza e remove: o que não vier em `items` deixa de ter limite (RN23.2: um limite por categoria e mês). Limite > 0 (RN23.1).
- Só categorias de despesa, padrão ou do próprio usuário: receita, "Metas/Reserva" ou categoria de outro usuário → `400`, com o id da categoria em `field`.

**Contas a pagar e a receber (RF25 a RF27):**

| Rota                           | Resultado                                                                                                                          |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/bills?type=&status=` | Contas pelo vencimento, das mais próximas para as mais distantes. `type`: `PAGAR`/`RECEBER`; `status`: `PENDENTE`/`VENCIDA`/`PAGA` |
| `GET /api/bills/summary`       | `{ toPayPending, toReceivePending, overdue }`: a pagar e a receber ainda não pagas (vencidas incluídas) e o total vencido          |
| `POST /api/bills`              | Cria (`type`, `description`, `amount`, `dueDate`, `categoryId`, `recurring` opcional) → `201`                                      |
| `PUT /api/bills/:id`           | Edita (mesmos campos) → `200`                                                                                                      |
| `DELETE /api/bills/:id`        | Exclui → `204`. A transação do pagamento, se houver, continua no extrato                                                           |
| `POST /api/bills/:id/pay`      | Paga ou recebe (`paidAt`, `amount`) → `201 { bill, transaction, nextBill }`                                                        |

- Cada conta vem com `status` (RN26.2: `PAGA` se tem pagamento; `VENCIDA` se o vencimento já passou; `PENDENTE` nos demais casos, inclusive vencendo hoje) e `daysUntilDue` (0 = vence hoje; negativo = vencida). "Hoje" é o dia no fuso do Brasil.
- A categoria segue o tipo: A pagar → despesa; A receber → receita. Padrão ou do próprio usuário, nunca "Metas/Reserva".
- **Pagar**, numa única operação no banco (RN26.1, RN25.3):
  - cria a transação, Saída (A pagar) ou Entrada (A receber), com o valor e a data do pagamento;
  - preenche `paidAt` e `transactionId`;
  - se a conta é recorrente, cria a do mês seguinte. O dia 31 vira o último dia de meses mais curtos. Se a do mês seguinte já existe (a conta voltou para Pendente porque a transação foi excluída e foi paga de novo), ela é reaproveitada em vez de criar outra.
- Pagar uma conta já paga → `409 BILL_ALREADY_PAID`, também com dois pedidos ao mesmo tempo.
- Excluir a transação do pagamento faz a conta voltar para Pendente (RN22.4, feito na API de transações).
- Conta de outro usuário → `404`.

**Alertas (RF07):**

| Rota                            | Resultado                                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------------------------- |
| `GET /api/alerts`               | `[{ key, rule, severity, title, message, link }]`, com os críticos primeiro, sem os dispensados |
| `POST /api/alerts/:key/dismiss` | `204`; o alerta não volta enquanto a chave for a mesma                                          |

- **Calculados na hora** (RN07.1 a RN07.4): somem sozinhos quando a condição deixa de existir, por exemplo ao pagar uma conta vencida.
- **As 8 regras do FE22**, cada uma numa função própria em `src/rules/alerts/`, com os mesmos limites, níveis e textos do frontend:

  | Regra                 | Nível   | Quando dispara                                                                |
  | --------------------- | ------- | ----------------------------------------------------------------------------- |
  | `orcamento-estourado` | Crítico | Gasto da categoria acima de 100% do limite do mês                             |
  | `orcamento-perto`     | Atenção | Gasto da categoria entre 80% e 100% do limite                                 |
  | `conta-vencida`       | Crítico | Conta sem pagamento com o vencimento já passado                               |
  | `conta-vencendo`      | Atenção | Conta pendente que vence hoje ou em até 3 dias                                |
  | `saldo-negativo`      | Crítico | Saldo atual − contas a pagar pendentes do mês < 0                             |
  | `mes-vermelho`        | Atenção | Despesas do mês maiores que as receitas do mês                                |
  | `meta-risco`          | Atenção | Meta atrasada, ou com prazo em até 30 dias e abaixo do esperado               |
  | `gasto-fora-padrao`   | Atenção | Despesa do mês maior que o dobro da média da categoria nos 3 meses anteriores |

- A `key` é `regra:item:AAAA-MM`. Dispensar grava a chave (RN07.5); como ela inclui o mês, o alerta pode voltar no mês seguinte se a condição continuar.
- As Configurações do usuário (`settings` em `User`) desligam os avisos de gasto alto (`spendingAlerts: false`) e de metas (`goalReminders: false`), como no frontend. Contas e saldo negativo sempre aparecem.
- Um teste unitário roda o `generateAlerts` do frontend e o da API sobre os mesmos dados e confere que o resultado é idêntico.

**Relatórios (RF17 a RF19):**

| Rota                                                        | Resultado                                                                                                                                                                                                                           |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/reports/categories?from=AAAA-MM-DD&to=AAAA-MM-DD` | `{ from, to, totals: { income, expense, result }, expenses, incomes }`; cada linha com `categoryId`, `name`, `color`, `total`, `percent` (sobre o total do mesmo tipo) e `count`, da maior para a menor                             |
| `GET /api/reports/compare?months=AAAA-MM,AAAA-MM,...`       | Por mês, em ordem: `income`, `expense`, `result`, `savingsRate` (resultado ÷ receitas, em %; `null` sem receitas), `topCategories` (as 5 maiores despesas) e `variation` em relação ao mês anterior da seleção (`null` no primeiro) |

- Qualquer intervalo de datas, com os dois dias incluídos (RN17.1, RN19.1). Data inicial depois da final ou intervalo maior que 24 meses → `400`.
- A comparação aceita de 2 a 6 meses (repetidos contam uma vez); fora disso → `400`. Mês sem dados aparece com zeros (RN18.1).
- A variação traz `absolute` e `percent` (`null` quando o valor anterior é zero); a da taxa de poupança é em pontos percentuais.
- Aportes e resgates de metas ("Metas/Reserva") não entram: são dinheiro guardado, não gasto nem ganho.
- O banco soma por categoria e tipo (e por mês, na comparação); `src/rules/reports.js` monta o resultado com as mesmas regras do frontend, e um teste unitário confere que sai igual.

**Configurações:** `GET /api/settings` → `{ spendingAlerts, goalReminders, weeklySummary, animations, hideBalances, autoBackup }`, as preferências salvas completadas com o padrão. `PATCH /api/settings` com uma ou mais dessas chaves (`true` ou `false`) muda só as enviadas e devolve todas; chave desconhecida, valor que não é `true`/`false` ou corpo vazio → `400`. Ficam no campo `settings` do usuário.

**Insights (RF21):** `GET /api/insights?month=AAAA-MM&limit=5` → `[{ type, title, message, impact }]`, do maior impacto para o menor (`impact` em reais). Padrão: mês atual e 5 (máximo 5); mês ou `limit` inválido → `400`.

- **Os 7 tipos do FE26**, cada um numa função própria em `src/rules/insights/`, com os mesmos dados mínimos, limites e textos do frontend:

  | Tipo                 | Aparece quando                                                                                     |
  | -------------------- | -------------------------------------------------------------------------------------------------- |
  | `variacao-categoria` | Gastou numa categoria ≥ 15% e ≥ R$ 50 acima da média dos meses anteriores (pelo menos 2 com dados) |
  | `reforco-positivo`   | O mesmo, abaixo da média                                                                           |
  | `maior-gasto`        | O mês tem pelo menos 5 despesas                                                                    |
  | `taxa-poupanca`      | O mês tem receita (compara com o mês anterior, se houver receita nele)                             |
  | `projecao-mes`       | É o mês atual, já passou do 7º dia e há despesa                                                    |
  | `ritmo-meta`         | Há meta ativa com prazo pela frente                                                                |
  | `gasto-recorrente`   | A mesma descrição aparece nos 3 últimos meses (as 2 de maior valor)                                |

- No mês atual, a variação por categoria compara com a média proporcional aos dias já passados, e só a partir do 7º dia.
- Aportes e resgates de metas não contam como gasto nem renda. Tipos sem dados suficientes não aparecem (RN21.2).
- **Só leitura** (RN21.3): a rota não grava nada; um teste garante que nenhuma escrita é feita.
- Um teste unitário roda o `generateInsights` do frontend e o da API sobre os mesmos dados (mês fechado e mês em andamento) e confere que o resultado é idêntico.

## Proteção e isolamento dos dados

- **Rotas públicas:** só `GET /api/health`, `POST /api/auth/register` e `POST /api/auth/login`. Todas as outras exigem o token: cada área é montada com o `requireAuth` na frente (`routes.use('/categories', requireAuth, categoryRoutes)`). Um endereço que não existe continua respondendo 404.
- **De quem são os dados:** o `requireAuth` coloca o id do usuário do token em `req.userId`. Ele nunca vem do corpo nem da URL.
- **Toda consulta filtra por `userId`:** as listagens usam `where: { userId }`, e ler, editar ou excluir um registro passa antes pelo `findOwned(model, id, userId, mensagem)` (`src/lib/ownership.js`).
- **Registro de outro usuário responde 404**, igual a um que não existe, para não revelar que ele existe (RN30.2).
- **Testes:** `src/isolation.test.js` e `tests/integration/auth.test.js` (no banco real) conferem que o usuário A não lê, não edita e não exclui os dados do B. Cada área nova repete esse teste com as próprias rotas.

## Formato dos erros

Todo erro responde no mesmo formato, com um código fixo para o frontend tratar:

```json
{ "error": { "code": "NOT_FOUND", "message": "Rota não encontrada: GET /api/x", "details": [] } }
```

- Erros esperados são lançados com `new AppError(status, code, message, details)`.
- Erros inesperados viram `500 INTERNAL_ERROR`, sem mostrar detalhes internos; o erro completo vai só para o log.
- JSON mal formado no corpo responde `400 INVALID_JSON`.
