# Finova – Frontend

Aplicação web do Finova, feita com React, Vite e React Router, em JavaScript e CSS puro.

## Como rodar

```bash
cd frontend
npm install
cp .env.example .env.local   # no PowerShell: Copy-Item .env.example .env.local
npm run dev
```

A aplicação abre em http://localhost:5173.

## Scripts

| Script                 | O que faz                             |
| ---------------------- | ------------------------------------- |
| `npm run dev`          | Sobe o servidor de desenvolvimento    |
| `npm run build`        | Gera a versão de produção em `dist/`  |
| `npm run preview`      | Serve a versão de produção localmente |
| `npm run lint`         | Verifica o código com ESLint          |
| `npm run lint:fix`     | Corrige o que o ESLint conseguir      |
| `npm run format`       | Formata o código com Prettier         |
| `npm run format:check` | Verifica se o código está formatado   |
| `npm run test`         | Roda os testes uma vez (Vitest)       |
| `npm run test:watch`   | Roda os testes a cada alteração       |

## Variáveis de ambiente

| Variável        | Descrição                                             |
| --------------- | ----------------------------------------------------- |
| `VITE_USE_MOCK` | `true` usa os dados simulados; `false` usa a API real |
| `VITE_API_URL`  | Endereço da API do backend                            |

## Publicação na Vercel

O projeto do frontend na Vercel usa a pasta raiz `frontend` (Vite, build `npm run build`, saída `dist`). O `vercel.json` manda toda rota para o `index.html`, para que links como `/transacoes` funcionem ao abrir ou recarregar a página.

Variáveis de ambiente: `VITE_USE_MOCK=false` e `VITE_API_URL` com o endereço da API publicada (terminado em `/api`). Nas prévias, `VITE_API_URL` aponta para a API da branch `develop` (`https://finova-api-git-develop-tamires-nunes-projects.vercel.app/api`), que usa o banco das prévias. Elas entram no build, então mudar uma delas pede um novo deploy. A API e as variáveis dela estão no [README do backend](../backend/README.md#publicação-na-vercel).

## Estrutura de pastas

```
src/
├── alerts/          # Lista de alertas e sino do cabeçalho
├── auth/            # Sessão do usuário (AuthProvider, useAuth)
├── components/      # Componentes reutilizáveis (Button, Card, Modal, PageHeader...)
├── insights/        # Bloco de insights (Relatórios e Dashboard)
├── layouts/         # Estruturas de página (AppLayout com menu lateral, AuthLayout)
├── mocks/           # Banco simulado no localStorage e dados iniciais
├── pages/           # Uma pasta por tela (Dashboard, Transacoes, Metas...)
├── routes/          # Caminhos das rotas e proteção de acesso
├── services/        # Acesso aos dados, um serviço por área, e o cliente HTTP da API (http.js)
├── store/           # Estado global com os dados do usuário (DataProvider, useData)
├── styles/          # Tokens de cores e tipografia, reset e estilos globais
├── test/            # Configuração dos testes
├── transactions/    # Formulário de transação, aberto de qualquer tela (useTransactionForm)
└── utils/           # Formatação, datas, períodos e regras de cálculo (utils/finance)
```

Novas pastas só são criadas quando uma issue precisar delas.

## Dados simulados

Com `VITE_USE_MOCK=true`, os serviços usam um banco simulado salvo no `localStorage`, com 6 meses de dados de exemplo.
As telas nunca acessam os dados direto: chamam os serviços de `src/services/`, e na integração com o backend muda só a implementação deles.

- Usuário de demonstração: `demo@finova.app`, senha `finova123`.
- Cada requisição demora cerca de 300 ms, como uma API real.
- Pelo console do navegador, em desenvolvimento:
  - `finovaMock.reset()` volta aos dados iniciais;
  - `finovaMock.setFailure(true)` faz todas as requisições falharem (para testar as telas de erro); `false` desliga.

## API real

Com `VITE_USE_MOCK=false`, os serviços chamam o backend em `VITE_API_URL` pelo cliente de `src/services/http.js`:

- envia e recebe JSON e manda `Authorization: Bearer <token>` quando há sessão (`auth: false` nas rotas públicas, como login e cadastro);
- todo erro vira um `ApiError` com `status`, `code`, `message` e `details`, como a API devolve, e com `fields` (`{ campo: mensagem }`), que os formulários usam para destacar os campos;
- sem resposta em 15 segundos, a chamada é cancelada com uma mensagem amigável (`code: 'TIMEOUT'`); sem conexão, `code: 'NETWORK_ERROR'`;
- um 401 numa rota com login encerra a sessão e o login avisa "Sua sessão expirou. Entre novamente." (o banco simulado faz o mesmo);
- `signal` cancela a chamada (`code: 'ABORTED'`), usado pela busca de transações.

Cada serviço escolhe a implementação com `selectService(simulado, api)`: os métodos que ainda não foram integrados continuam no simulado, que responde 503 (`code: 'NOT_INTEGRATED'`) com a API ligada. Até o fim da M7, o estado global (`DataProvider`) carrega essas áreas vazias, para as já integradas funcionarem. Os simulados continuam disponíveis para desenvolvimento e testes.

| Área                      | Rotas da API                                                       | Issue |
| ------------------------- | ------------------------------------------------------------------ | ----- |
| Login e cadastro          | `POST /auth/login`, `POST /auth/register`, `GET /auth/me`          | INT02 |
| Perfil e senha            | `PUT /auth/me`, `PUT /auth/password`                               | BE19  |
| Transações e categorias   | `/transactions` (listagem, criar, editar, excluir), `/categories`  | INT03 |
| Dashboard e alertas       | `/dashboard/*`, `GET /goals?status=active`, `/alerts`              | INT04 |
| Metas, aportes e resgates | `/goals`, `/goals/:id/contributions`                               | INT05 |
| Orçamento e contas        | `/budgets` (com `copy-previous`), `/bills` (com `summary` e `pay`) | INT06 |
| Relatórios e insights     | `/reports/categories`, `/reports/compare`, `/insights`             | INT07 |
| Configurações             | `/settings`                                                        | BE18  |

Ao abrir o app com uma sessão salva, o token é conferido com `GET /auth/me` (e os dados do usuário são atualizados); token recusado leva ao login. No Perfil, salvar usa `PUT /auth/me` e atualiza o nome no resto do sistema; o cartão Senha troca a senha com `PUT /auth/password`, conferindo a atual. Recuperar senha ainda não tem rota no backend.

Na tela de Transações, filtros, busca, ordenação e página viram parâmetros da `GET /transactions`: o servidor filtra e pagina, e os totais acima da tabela vêm de `meta.totals`. A busca espera 300 ms depois da digitação e cancela a requisição anterior. O estado global ainda busca todas as transações (em páginas de 100) para a tela de Transações saber se há alguma e para o aviso de saldo no aporte.

No Dashboard, cada bloco (resumo, gráficos, últimas transações, metas) busca a sua rota com o hook `useLoad`: mostra skeleton enquanto carrega e, se falhar, só aquele bloco avisa com "Tentar novamente". O resumo vem de `/dashboard/summary`; a variação compara com o mês anterior até o mesmo dia, usando os totais de `GET /transactions`. O gráfico de evolução aceita até 24 meses, como a API. Toda alteração feita por `mutate` soma 1 em `changes` no estado global, e os blocos buscam de novo, mantendo os valores na tela até a resposta. Ao trocar de mês ou período, o bloco volta ao skeleton, para não mostrar valores do período anterior. Os alertas vêm de `GET /alerts` e "Dispensar" chama `POST /alerts/:key/dismiss`.

Cada meta vem da API com `accumulated`, `progressPercent`, `remaining`, `expectedProgressPercent` e `status` já calculados; o simulado devolve o mesmo formato com `describeGoal` (`utils/finance`). Um aporte ou resgate "do saldo" cria a transação em Metas/Reserva no servidor, e o `mutate` recarrega saldo e transações. Se a API recusa um resgate maior que o acumulado, a mensagem aparece no campo Valor.

No Orçamento, `GET /budgets?month` já traz cada limite com a categoria, o gasto, a % e o status, os totais e as categorias com gasto sem limite; a tela busca de novo a cada alteração (`changes`), como os blocos do Dashboard. Em Contas, cada conta vem com `status` e `daysUntilDue`, e os três totais vêm de `GET /bills/summary`. Pagar (`POST /bills/:id/pay`) cria a transação e, se a conta é recorrente, a do mês seguinte; o `mutate` recarrega contas, saldo, transações e alertas, então a próxima conta aparece sem recarregar a página. Os simulados devolvem os mesmos formatos (`describeBill` em `utils/finance`).

Nos Relatórios, o relatório por categoria vem de `GET /reports/categories` (período de até 24 meses, como a API aceita) e a comparação de `GET /reports/compare?months=`; os insights do Dashboard e dos Relatórios vêm de `GET /insights`. Todos buscam de novo a cada alteração (`changes`). A exportação usa os totais que a API devolveu para o período da tela e, para a lista do CSV e do PDF, busca todas as páginas de `GET /transactions` do período (`pageSize: 0`), não só a primeira (RN20.2).

Para testar com a API na sua máquina, crie um `.env.development.local` (não vai para o Git) com `VITE_USE_MOCK=false`, suba o backend e reinicie o `npm run dev`.
