# Finova

Aplicação web de finanças pessoais. O Finova ajuda a pessoa a registrar receitas e despesas, entender para onde vai o dinheiro, planejar o mês e acompanhar objetivos de economia.

- **App publicado:** https://finova-tn.vercel.app
- **API:** https://finova-api-peach.vercel.app/api (`GET /api/health` responde `{ "status": "ok" }`)

![Dashboard do Finova com saldo, receitas e despesas do mês, gráficos e alertas](docs/screenshots/dashboard.png)

| Transações                                                                   | Metas                                                       | Relatórios                                                                     | Celular                                                         |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| ![Tabela de transações com filtros e busca](docs/screenshots/transacoes.png) | ![Metas com progresso e status](docs/screenshots/metas.png) | ![Relatório com insights e totais do período](docs/screenshots/relatorios.png) | ![Dashboard no celular](docs/screenshots/celular-dashboard.png) |

As capturas usam o usuário de demonstração, com dados fictícios.

## O que o Finova faz

| Área           | Funcionalidades                                                                                                                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Conta**      | Cadastro, login e saída. A sessão continua ao recarregar a página.                                                                                                                                                                                                       |
| **Dashboard**  | Saldo atual, receitas e despesas do mês com a variação em relação ao mês anterior, progresso das metas, gráficos de receitas vs despesas, evolução do saldo e gastos por categoria, últimas transações, alertas e insights. Um seletor de mês vale para todos os blocos. |
| **Transações** | Cadastrar, editar e excluir receitas e despesas. Tabela com paginação, filtros (período, categorias, tipo e faixa de valores), busca sem diferenciar acentos e ordenação. Os filtros ficam na URL.                                                                       |
| **Metas**      | Criar, editar e excluir metas com valor alvo e prazo. Aportes e resgates (do saldo ou manuais), histórico e status automático: Em dia, Atrasada ou Concluída.                                                                                                            |
| **Orçamento**  | Limite de gasto por categoria em cada mês, cópia do mês anterior e acompanhamento: quanto já foi gasto, porcentagem e status (Dentro do limite, Próximo do limite ou Estourado).                                                                                         |
| **Contas**     | Contas a pagar e a receber, com vencimento e opção de repetir todo mês. Status (Pendente, Vencida ou Paga), totais e a ação "Marcar como paga", que lança a transação e cria a conta do mês seguinte.                                                                    |
| **Alertas**    | Gerados a partir dos dados: orçamento estourado ou perto do limite, conta vencida ou vencendo, saldo que vai ficar negativo, mês no vermelho, meta em risco e gasto fora do padrão. Sino no topo com a quantidade e opção de dispensar.                                  |
| **Relatórios** | Receitas e despesas por categoria em qualquer período, comparação de 2 a 6 meses com a variação de cada indicador, insights automáticos e exportação em PDF e CSV.                                                                                                       |
| **Categorias** | Categorias padrão de receita e despesa, e categorias próprias de cada usuário.                                                                                                                                                                                           |

> **Ainda só no modo simulado:** o pedido de nova senha ("Esqueceu a senha?") não tem rota na API, porque precisa de um serviço de e-mail. Com a API ligada, ele não envia nada. Não faz parte dos requisitos do MVP (RF01 a RF30).

## Tecnologias e por que cada uma

| Parte    | Tecnologia                                                                              | Por quê                                                                                                    |
| -------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Frontend | [React 19](https://react.dev) + [Vite](https://vite.dev), em JavaScript                 | Componentes reutilizáveis para muitas telas parecidas; o Vite deixa o desenvolvimento e o build rápidos.   |
| Frontend | [React Router](https://reactrouter.com)                                                 | Uma URL por tela, com filtros e período guardados na URL (dá para recarregar ou compartilhar o link).      |
| Frontend | CSS puro com design tokens                                                              | Sem dependência de framework de estilos; cores, tipografia e espaçamentos ficam em variáveis num só lugar. |
| Frontend | [Recharts](https://recharts.org)                                                        | Gráficos de barras, linha e rosca prontos para React, com legendas e tooltips.                             |
| Frontend | [jsPDF](https://github.com/parallax/jsPDF) + jspdf-autotable                            | O PDF é gerado no navegador, sem precisar de um servidor para isso.                                        |
| Backend  | Node.js + [Express 5](https://expressjs.com), em JavaScript                             | A mesma linguagem do frontend (as regras de cálculo são compartilhadas) e uma API REST simples.            |
| Backend  | [Prisma](https://www.prisma.io) + PostgreSQL ([Neon](https://neon.tech))                | Banco relacional para dados financeiros, com migrações versionadas e consultas com tipos conferidos.       |
| Backend  | JWT + bcrypt                                                                            | Login sem sessão no servidor (bom para funções serverless) e senhas guardadas só como hash.                |
| Os dois  | [Vitest](https://vitest.dev), [Testing Library](https://testing-library.com), supertest | Testes rápidos das regras, das telas como o usuário as usa e das rotas da API com um banco de teste.       |
| Os dois  | ESLint + Prettier                                                                       | Código com o mesmo estilo e erros comuns apontados antes do commit.                                        |
| Os dois  | [Vercel](https://vercel.com) + GitHub Actions                                           | Publicação automática a cada merge, prévias por PR e CI com lint, testes e build.                          |

## Como rodar

Requisitos: [Node.js](https://nodejs.org) 20 ou mais recente. Para o banco local, [Docker](https://www.docker.com).

### 1. Só o frontend, com dados simulados

Não precisa de backend nem de banco: os dados ficam no `localStorage` do navegador.

```bash
cd frontend
npm install
cp .env.example .env.local   # no PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Abra http://localhost:5173 e entre com o usuário de demonstração:

- **E-mail:** `demo@finova.app`
- **Senha:** `finova123`

Ele já vem com 6 meses de transações, 3 metas, orçamento do mês e contas a pagar e a receber. Também dá para criar uma conta nova na tela de cadastro, que começa vazia.

### 2. O backend, com o banco no Docker

```bash
cd backend
npm install
cp .env.example .env         # já aponta para o banco do Docker
docker compose up -d         # PostgreSQL em localhost:5432 (e um banco de teste em 5433)
npm run db:deploy            # cria as tabelas
npm run db:seed -- --demo    # categorias padrão e o usuário de demonstração
npm run dev
```

No `.env`, troque o `JWT_SECRET` por um texto longo e aleatório (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). A API sobe em http://localhost:3333/api. Para usar o Neon ou outro PostgreSQL na nuvem, veja o [README do backend](backend/README.md#banco-de-dados).

### 3. Os dois juntos

Com o backend rodando (passo 2), aponte o frontend para ele no `frontend/.env.local`:

```bash
VITE_USE_MOCK=false
VITE_API_URL=http://localhost:3333/api
```

Reinicie o `npm run dev` do frontend e entre com o mesmo usuário de demonstração, agora gravado no banco.

## Variáveis de ambiente

Os arquivos `.env*` nunca vão para o repositório; os modelos são os `.env.example` de cada pasta. Em produção, as variáveis ficam só na Vercel.

**Frontend** (`frontend/.env.local`):

| Variável        | Padrão                      | Para que serve                                        |
| --------------- | --------------------------- | ----------------------------------------------------- |
| `VITE_USE_MOCK` | `true`                      | `true` usa os dados simulados; `false` usa a API real |
| `VITE_API_URL`  | `http://localhost:3333/api` | Endereço da API, terminado em `/api`                  |

**Backend** (`backend/.env`, ou `.env.local` gerado pelo CLI do Neon):

| Variável                | Padrão                  | Para que serve                                                                |
| ----------------------- | ----------------------- | ----------------------------------------------------------------------------- |
| `DATABASE_URL`          | —                       | Endereço do PostgreSQL usado pela API (no Neon, a conexão com pooler)         |
| `DATABASE_URL_UNPOOLED` | —                       | Conexão direta, usada nas migrações                                           |
| `JWT_SECRET`            | —                       | Segredo que assina os tokens de login (obrigatório)                           |
| `JWT_EXPIRES_IN`        | `1d`                    | Validade do token                                                             |
| `FRONTEND_URL`          | `http://localhost:5173` | Endereços que podem chamar a API pelo navegador (vírgulas e `*` para prévias) |
| `PORT`                  | `3333`                  | Porta da API local                                                            |
| `TEST_DATABASE_URL`     | —                       | Banco dos testes de integração (no `.env.test`)                               |

## Scripts

| Script               | Frontend                           | Backend                                                        |
| -------------------- | ---------------------------------- | -------------------------------------------------------------- |
| `npm run dev`        | Servidor de desenvolvimento (Vite) | API com reinício automático (nodemon)                          |
| `npm run build`      | Versão de produção em `dist/`      | —                                                              |
| `npm start`          | —                                  | API sem reinício automático                                    |
| `npm test`           | Testes (Vitest)                    | Testes unitários e de integração                               |
| `npm run lint`       | ESLint                             | ESLint                                                         |
| `npm run format`     | Prettier                           | Prettier                                                       |
| `npm run db:migrate` | —                                  | Cria e aplica uma migração depois de mudar o modelo            |
| `npm run db:deploy`  | —                                  | Aplica as migrações pendentes                                  |
| `npm run db:seed`    | —                                  | Categorias padrão (`-- --demo` cria o usuário de demonstração) |

A lista completa está no [README do frontend](frontend/README.md#scripts) e no [do backend](backend/README.md#comandos).

## Como o sistema está organizado

```
Finova/
├── frontend/          # Aplicação React (Vite)
│   └── src/
│       ├── pages/     # Uma pasta por tela
│       ├── components/# Componentes reutilizáveis
│       ├── store/     # Estado global com os dados do usuário
│       ├── services/  # Acesso aos dados: simulado (mocks/) ou API (http.js)
│       ├── mocks/     # Banco simulado no localStorage e dados de demonstração
│       └── utils/     # Formatação, datas e regras de cálculo (utils/finance)
├── backend/           # API em Node + Express
│   ├── api/index.js   # Função serverless da Vercel (exporta o app do Express)
│   ├── src/           # routes → controllers → validators → services → Prisma
│   ├── prisma/        # Modelo do banco, migrações e seed
│   └── tests/         # Testes de integração com PostgreSQL
├── docs/
│   ├── backlog/       # Requisitos, regras de negócio e as 57 issues, em 7 milestones
│   ├── qa/            # Roteiro de teste manual
│   └── screenshots/   # Capturas usadas neste README
└── .github/workflows/ # CI (lint, testes e build)
```

```
Navegador                                  Vercel
┌──────────────────────────────┐           ┌──────────────────────────────────┐          ┌──────────┐
│ Telas → Estado global →      │  HTTPS    │ Express (função serverless)      │  Prisma  │ Postgres │
│ Serviços → cliente HTTP      │ ────────► │ rotas → validação → serviços     │ ───────► │ (Neon)   │
│ (ou mocks no localStorage)   │  JWT      │ (regras em src/rules)            │          │          │
└──────────────────────────────┘           └──────────────────────────────────┘          └──────────┘
```

- **Serviços do frontend:** um por área. Cada um tem duas versões com a mesma entrada e saída, a simulada e a da API; `VITE_USE_MOCK` escolhe qual usar, e as telas não mudam.
- **Estado global:** qualquer alteração recarrega os dados, então todas as telas mudam juntas.
- **Regras de cálculo:** funções puras e testadas (saldo, metas, orçamento, contas, alertas, relatórios e insights) em `frontend/src/utils/finance`. O backend usa as mesmas regras em `backend/src/rules`, e os testes conferem que os dois lados dão o mesmo resultado.
- **API:** cada rota passa por validação, confere o login (JWT) e só enxerga os dados do próprio usuário. Os erros seguem um formato único: `{ error: { code, message, details } }`.

## Rotas da API

Todas ficam em `/api`. Menos as de cadastro, login e health, todas exigem o cabeçalho `Authorization: Bearer <token>`.

| Área          | Rotas                                                                                                                   |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Saúde         | `GET /health`                                                                                                           |
| Conta         | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PUT /auth/me`, `PUT /auth/password`                         |
| Categorias    | `GET /categories`, `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id`                                  |
| Transações    | `GET /transactions`, `POST /transactions`, `GET /transactions/:id`, `PUT /transactions/:id`, `DELETE /transactions/:id` |
| Dashboard     | `GET /dashboard/summary`, `GET /dashboard/evolution`, `GET /dashboard/expenses-by-category`, `GET /dashboard/recent`    |
| Metas         | `GET /goals`, `POST /goals`, `GET /goals/:id`, `PUT /goals/:id`, `DELETE /goals/:id`                                    |
| Aportes       | `GET /goals/:id/contributions`, `POST /goals/:id/contributions`, `DELETE /goals/:id/contributions/:contributionId`      |
| Orçamento     | `GET /budgets?month=`, `PUT /budgets/:month`, `POST /budgets/:month/copy-previous`                                      |
| Contas        | `GET /bills`, `GET /bills/summary`, `POST /bills`, `PUT /bills/:id`, `DELETE /bills/:id`, `POST /bills/:id/pay`         |
| Alertas       | `GET /alerts`, `POST /alerts/:key/dismiss`                                                                              |
| Relatórios    | `GET /reports/categories?from=&to=`, `GET /reports/compare?months=`                                                     |
| Insights      | `GET /insights?month=&limit=`                                                                                           |
| Configurações | `GET /settings`, `PATCH /settings`                                                                                      |

Os campos, filtros, respostas e erros de cada rota estão no [README do backend](backend/README.md#rotas).

## Publicação

A API e o frontend são dois projetos na Vercel ligados a este repositório: a `main` vira produção e cada PR ganha uma prévia. O banco é o PostgreSQL do Neon, com uma branch separada para as prévias. O passo a passo e as variáveis de cada ambiente estão no [README do backend](backend/README.md#publicação-na-vercel) e no [do frontend](frontend/README.md#publicação-na-vercel).

Se o endereço do frontend mudar (domínio novo no projeto da Vercel), acrescente o novo no `FRONTEND_URL` da API (Production) e publique a API de novo. Sem isso, o navegador bloqueia as chamadas à API e ninguém consegue entrar.

## Principais regras de negócio

- **Saldo** = soma das receitas − soma das despesas, de todas as transações.
- **Aportes em metas:** o aporte "do saldo" lança uma despesa na categoria "Metas/Reserva"; o resgate lança uma receita. Essa categoria não entra nos gráficos de gastos, no orçamento nem nos relatórios, porque é dinheiro guardado, e não gasto.
- **Meta atrasada:** o prazo passou sem concluir, ou o progresso está mais de 10 pontos percentuais abaixo do esperado para a data.
- **Orçamento:** Dentro do limite (< 80%), Próximo do limite (80% a 100%) e Estourado (> 100%).
- **Conta recorrente:** ao ser paga, a conta do mês seguinte é criada automaticamente, só uma vez, mesmo que a conta seja paga de novo.
- **Alerta dispensado** não volta no mesmo mês.
- **Insights** só aparecem quando há dados suficientes. Uma variação só vira insight se for de pelo menos 15% e R$ 50. São no máximo 5, os de maior impacto em reais primeiro.

## Documentação

- [Backlog](docs/backlog/README.md): milestones, issues, decisões tomadas e a rastreabilidade de cada requisito (RF01 a RF30) até as issues de frontend, backend e integração.
- Requisitos e regras de negócio (RN) de cada funcionalidade: nos arquivos de cada milestone, de [M1](docs/backlog/M1-fundacao-frontend.md) a [M7](docs/backlog/M7-integracao-deploy.md).
- [Roteiro de teste manual](docs/qa/roteiro.md): um caso por requisito, para rodar no ambiente publicado.
- [README do frontend](frontend/README.md) e [do backend](backend/README.md): detalhes de cada parte.

## Design

- Paleta índigo (`#4F46E5`) com cores próprias para receitas (verde), despesas (vermelho), atenção (âmbar) e informação (azul).
- Tipografia: Newsreader nos títulos e Plus Jakarta Sans no restante.
- Contraste conferido nas regras da WCAG AA por testes automáticos.
- Navegação completa pelo teclado, rótulos para leitores de tela e layout que se adapta ao celular, com o menu em gaveta.

## Como o projeto é desenvolvido

- **Branches:** `main` (versão estável), `develop` (integração) e uma branch por issue: `feature/<número>-<nome>`, criada a partir da `develop`.
- **Pull requests:** cada issue vai para a `develop` por PR; a `develop` vai para a `main` ao fim de cada etapa.
- **CI:** o GitHub Actions roda lint, testes e build do frontend e lint e testes do backend (com um PostgreSQL de teste) a cada push e pull request para a `main` e a `develop`.
- **Acompanhamento:** issues e milestones no GitHub, com o quadro "Finova Project".
- **Teste manual:** antes da entrega, todos os requisitos são testados no ambiente publicado seguindo o [roteiro de teste](docs/qa/roteiro.md); cada falha vira uma issue com a label `bug`.

| Milestone | Conteúdo                                                                                | Situação     |
| --------- | --------------------------------------------------------------------------------------- | ------------ |
| M1        | Fundação do frontend: projeto, design system, layout, dados simulados, cálculos e login | Concluída    |
| M2        | Transações e Dashboard                                                                  | Concluída    |
| M3        | Metas, orçamento, contas e alertas                                                      | Concluída    |
| M4        | Relatórios, exportação, insights, categorias, estados e responsividade                  | Concluída    |
| M5        | Backend: API, banco, autenticação, categorias e transações                              | Concluída    |
| M6        | Backend: Dashboard, metas, orçamento, contas, alertas, relatórios e insights            | Concluída    |
| M7        | Integração, publicação, teste completo e documentação final                             | Em andamento |
