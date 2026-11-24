# M5 – Backend: Fundação e Transações

Objetivo: API em Node + Express com banco PostgreSQL via Prisma, autenticação com JWT, categorias, transações completas e testes automatizados.

Padrões que valem para todas as issues do backend:
- Rotas com prefixo `/api`.
- Erros sempre no formato `{ "error": { "code": "...", "message": "...", "details": [...] } }`.
- Toda consulta filtra pelo usuário logado (`userId`).
- Valores em `Decimal(12,2)`; datas de transação sem horário.
- As regras de cálculo seguem as mesmas definições do FE06.

---

## BE01 · Criar o projeto backend com Node e Express

- **Milestone:** M5 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `infra` `prioridade: alta`
- **Requisitos:** — (stack do PDF)
- **Depende de:** —

**Descrição**
Criar a API em `backend/` com Express e JavaScript, com estrutura de pastas, configuração por variáveis de ambiente e tratamento de erros padronizado.

**Regras de negócio**
- A linguagem é JavaScript (stack do PDF).
- A API só aceita requisições do endereço do frontend (CORS).

**Critérios de aceite**
- [ ] Projeto em `backend/` com Express em JavaScript
- [ ] Pastas: `src/routes`, `src/controllers`, `src/services`, `src/middlewares`, `src/validators`, `src/lib`, `src/rules`
- [ ] `app.js` (cria a aplicação) separado de `server.js` (sobe o servidor), para funcionar também na Vercel
- [ ] Variáveis de ambiente com `dotenv` e um `.env.example` (`DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, `PORT`)
- [ ] CORS liberado só para `FRONTEND_URL`
- [ ] Middleware de erro no formato padrão; erros inesperados viram 500 sem expor detalhes internos
- [ ] Rota inexistente responde 404 no formato padrão
- [ ] `GET /api/health` responde `{ status: "ok" }`
- [ ] Scripts `dev` (nodemon), `start`, `lint` e `test`; ESLint configurado

---

## BE02 · Banco de dados com Prisma e PostgreSQL

- **Milestone:** M5 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `infra` `prioridade: alta`
- **Requisitos:** base para todos
- **Depende de:** BE01

**Descrição**
Criar o modelo de dados no Prisma, as migrações, os dados iniciais e um banco local com Docker.

**Regras de negócio**
- RN08.3: o tipo de transação é Entrada ou Saída.
- RN23.2: cada categoria tem no máximo um orçamento por mês.
- RN28.2: o aporte é manual ou por transação.

**Critérios de aceite**
- [ ] `docker-compose.yml` com PostgreSQL para desenvolvimento e testes
- [ ] Prisma configurado, com o primeiro `prisma migrate dev` feito
- [ ] Tabelas criadas:
  - `User`: id, name, email (único), passwordHash, createdAt
  - `Category`: id, name, type (`ENTRADA`/`SAIDA`), color, isDefault, isSystem, userId (vazio para categorias padrão)
  - `Transaction`: id, userId, categoryId, type, amount, description, date, createdAt, updatedAt
  - `Goal`: id, userId, name, targetAmount, deadline, createdAt
  - `GoalContribution`: id, goalId, amount (negativo = resgate), date, source (`MANUAL`/`TRANSACAO`), transactionId (único, opcional)
  - `Budget`: id, userId, categoryId, month (`AAAA-MM`), limit — único por (userId, categoryId, month)
  - `Bill`: id, userId, categoryId, type (`PAGAR`/`RECEBER`), description, amount, dueDate, recurring, paidAt, transactionId (único, opcional)
  - `DismissedAlert`: id, userId, alertKey — único por (userId, alertKey)
- [ ] Índices em (userId, date) nas transações e (userId, dueDate) nas contas
- [ ] Excluir uma meta não exclui as transações dos aportes, só remove o vínculo (decisão 7 do README)
- [ ] O seed cria as categorias padrão (as mesmas do FE05) e a categoria do sistema "Metas/Reserva"
- [ ] Seed opcional de um usuário de demonstração com 6 meses de dados

---

## BE03 · Cadastro e login de usuário

- **Milestone:** M5 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `auth` `novo-requisito` `prioridade: alta`
- **Requisitos:** RF29, RF30
- **Depende de:** BE02

**Descrição**
Rotas de cadastro, login e dados do usuário logado, com senha protegida por bcrypt e token JWT.

**Regras de negócio**
- RN29.1: o cadastro pede nome, e-mail e senha.
- RN29.2: cada e-mail só pode ser usado uma vez.
- RN29.3: a senha tem no mínimo 8 caracteres e é guardada com hash bcrypt.
- RN30.1: o login com e-mail e senha gera um token JWT.

**Critérios de aceite**
- [ ] `POST /api/auth/register` → 201 com `{ user, token }`; e-mail já usado → 409; dados inválidos → 400 com os detalhes
- [ ] `POST /api/auth/login` → 200 com `{ user, token }`; dados errados → 401 com mensagem genérica
- [ ] `GET /api/auth/me` → dados do usuário logado
- [ ] Senha guardada com bcrypt (custo 10); `passwordHash` nunca aparece nas respostas
- [ ] E-mail guardado em letras minúsculas e sem espaços
- [ ] Token assinado com `JWT_SECRET` e validade de `JWT_EXPIRES_IN` (padrão 1 dia)

---

## BE04 · Proteção de rotas e isolamento de dados por usuário

- **Milestone:** M5 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `auth` `prioridade: alta`
- **Requisitos:** RF30
- **Depende de:** BE03

**Descrição**
Middleware que exige um token válido em todas as rotas, menos cadastro, login e health, e garante que cada usuário só acesse os próprios dados.

**Regras de negócio**
- RN30.2: cada usuário só acessa os próprios dados.
- RN30.3: sessão expirada leva o usuário de volta ao login.

**Critérios de aceite**
- [ ] Middleware lê `Authorization: Bearer <token>` e coloca `req.userId`
- [ ] Sem token ou com token inválido → 401 `INVALID_TOKEN`; token expirado → 401 `TOKEN_EXPIRED` (o frontend usa isso para mandar ao login)
- [ ] Todas as consultas dos serviços filtram por `userId`
- [ ] Acessar um registro de outro usuário responde 404, sem revelar que ele existe
- [ ] Teste automatizado: o usuário A não lê, edita nem exclui dados do usuário B

---

## BE05 · API de categorias

- **Milestone:** M5 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `categorias` `prioridade: alta`
- **Requisitos:** apoio ao RF08
- **Depende de:** BE04

**Descrição**
Listar as categorias (padrão e do usuário) e permitir criar, editar e excluir as do usuário.

**Regras de negócio**
- Categorias padrão e "Metas/Reserva" não podem ser editadas nem excluídas.
- Uma categoria em uso não pode ser excluída.
- Não pode haver duas categorias com o mesmo nome e tipo para o mesmo usuário.

**Critérios de aceite**
- [ ] `GET /api/categories?type=` → categorias padrão + as do usuário
- [ ] `POST /api/categories`, `PUT /api/categories/:id` e `DELETE /api/categories/:id`
- [ ] Editar ou excluir categoria padrão ou do sistema → 403
- [ ] Excluir categoria em uso → 409, informando quantos itens usam ela
- [ ] Nome repetido no mesmo tipo → 409

---

## BE06 · API de transações: criar, ver, editar e excluir

- **Milestone:** M5 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `transações` `novo-requisito` `prioridade: alta`
- **Requisitos:** RF08, RF09, RF22
- **Depende de:** BE05

**Descrição**
Rotas para criar, ver, editar e excluir transações, mantendo os aportes de metas e as contas coerentes.

**Regras de negócio**
- RN08.1 a RN08.3: data, descrição, categoria, valor e tipo obrigatórios; valor > 0; tipo `ENTRADA` ou `SAIDA`.
- RN09.1: depois de editar, os cálculos refletem a alteração (são feitos na hora da consulta).
- RN22.2 a RN22.4: excluir remove o aporte ligado e faz a conta ligada voltar para Pendente.
- RN28.4: editar a transação de um aporte atualiza o valor do aporte.

**Critérios de aceite**
- [ ] `POST /api/transactions` → 201
- [ ] `GET /api/transactions/:id` → 200
- [ ] `PUT /api/transactions/:id` → 200
- [ ] `DELETE /api/transactions/:id` → 204
- [ ] O tipo da categoria tem que ser igual ao tipo da transação; se não for, → 400
- [ ] A categoria tem que ser padrão ou do próprio usuário
- [ ] Editar uma transação de aporte atualiza o valor do aporte; editar a de um resgate mantém o valor negativo
- [ ] Excluir apaga o aporte ligado ou limpa `paidAt` e `transactionId` da conta ligada, tudo numa única operação no banco (`prisma.$transaction`)
- [ ] Testes cobrindo validações, aporte e conta

---

## BE07 · API de listagem de transações com filtros, busca e ordenação

- **Milestone:** M5 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `transações` `prioridade: alta`
- **Requisitos:** RF10, RF11, RF12, RF13
- **Depende de:** BE06

**Descrição**
Rota de listagem paginada com todos os filtros, a busca e as ordenações da tela de transações.

**Regras de negócio**
- RN10.1 e RN10.2: devolve data, descrição, categoria, valor e tipo; ordem padrão por data decrescente.
- RN11.1 a RN11.3: filtros por período, categoria e faixa de valores.
- RN12.1: busca por descrição.
- RN13.1 a RN13.3: ordenação por data, valor e categoria.

**Critérios de aceite**
- [ ] `GET /api/transactions` aceita `from`, `to`, `categoryIds`, `type`, `minAmount`, `maxAmount`, `q`, `sortBy` (`date`/`amount`/`category`), `order` (`asc`/`desc`), `page` e `pageSize` (padrão 20, máximo 100)
- [ ] Resposta `{ data: [...], meta: { page, pageSize, total } }`, com o nome e a cor da categoria em cada item
- [ ] Busca sem diferenciar maiúsculas (`mode: "insensitive"`)
- [ ] Parâmetros inválidos (data ruim, mínimo > máximo, `sortBy` desconhecido) → 400
- [ ] Desempate da ordenação pela data de criação, para a paginação ser estável

---

## BE08 · Testes automatizados da API

- **Milestone:** M5 · **Prioridade:** 🟡 Média
- **Labels:** `backend` `teste` `infra` `prioridade: média`
- **Requisitos:** —
- **Depende de:** BE01, BE02

**Descrição**
Configurar os testes de integração da API com um banco de teste e incluí-los no CI.

**Regras de negócio**
- Os testes nunca usam o banco de desenvolvimento nem o de produção.

**Critérios de aceite**
- [ ] Vitest + supertest configurados no backend
- [ ] Banco de teste separado (`DATABASE_URL` de teste), com migrações aplicadas e dados limpos entre os testes
- [ ] Funções de apoio para criar um usuário de teste e obter o token
- [ ] Testes de autenticação (BE03 e BE04) e de transações (BE06 e BE07)
- [ ] Job do backend no CI (INF01), com PostgreSQL como serviço, rodando `lint` e `test`
- [ ] Toda issue de backend seguinte inclui os próprios testes
