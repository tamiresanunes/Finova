# M7 – Integração e Deploy

Objetivo: trocar os dados simulados pela API real, publicar o sistema na Vercel, testar tudo de ponta a ponta e documentar.

---

## INT01 · Cliente HTTP e troca entre mock e API

- **Milestone:** M7 · **Prioridade:** 🔴 Alta
- **Labels:** `integração` `frontend` `prioridade: alta`
- **Requisitos:** base para a integração
- **Depende de:** FE05, BE01

**Descrição**
Criar no frontend a função que faz as chamadas à API e permitir escolher, por variável de ambiente, entre os serviços simulados e a API real.

**Regras de negócio**
- As telas não mudam: só a implementação dos serviços é trocada.

**Critérios de aceite**
- [ ] `src/services/http.js` com `fetch`, usando `VITE_API_URL`, enviando JSON e o cabeçalho `Authorization` quando houver token
- [ ] Erros da API convertidos num formato único `{ code, message, details }`, usado pelos formulários e mensagens
- [ ] Resposta 401 chama uma função central de "sessão expirada"
- [ ] `VITE_USE_MOCK=false` faz todos os serviços usarem a API; os mocks continuam disponíveis para desenvolvimento e testes
- [ ] Timeout de requisição com mensagem amigável

---

## INT02 · Integrar login e cadastro

- **Milestone:** M7 · **Prioridade:** 🔴 Alta
- **Labels:** `integração` `auth` `prioridade: alta`
- **Requisitos:** RF29, RF30
- **Depende de:** INT01, BE03, BE04

**Descrição**
Ligar as telas de login e cadastro e a sessão do usuário à API real.

**Regras de negócio**
- RN29.1 a RN29.3 e RN30.1 a RN30.3.

**Critérios de aceite**
- [ ] Cadastro e login usam `/api/auth/register` e `/api/auth/login`
- [ ] Token salvo; ao abrir o app, a sessão é confirmada com `/api/auth/me`
- [ ] Erros da API (e-mail já usado, dados errados) aparecem nos formulários
- [ ] Token expirado leva ao login com a mensagem "Sua sessão expirou, entre novamente"
- [ ] "Sair" apaga o token e os dados em memória
- [ ] Dois usuários diferentes no mesmo navegador não veem os dados um do outro

---

## INT03 · Integrar transações e categorias

- **Milestone:** M7 · **Prioridade:** 🔴 Alta
- **Labels:** `integração` `transações` `categorias` `prioridade: alta`
- **Requisitos:** RF08 a RF13, RF22
- **Depende de:** INT02, BE05, BE06, BE07

**Descrição**
Ligar o formulário, a tabela, os filtros, a busca, a ordenação, a exclusão e a tela de categorias à API.

**Regras de negócio**
- RN08.1 a RN13.3 e RN22.1 a RN22.4.

**Critérios de aceite**
- [ ] Filtros, busca, ordenação e paginação viram parâmetros da `GET /api/transactions`; a paginação passa a ser feita no servidor
- [ ] Erros de validação da API aparecem nos campos do formulário
- [ ] Criar, editar e excluir atualizam as telas que dependem das transações (dashboard, metas, orçamento e contas)
- [ ] A tela de categorias (FE27) usa a `/api/categories`, com os erros 403 e 409 tratados
- [ ] Busca sem requisições em excesso (espera após a digitação e cancela a requisição anterior)

---

## INT04 · Integrar dashboard e alertas

- **Milestone:** M7 · **Prioridade:** 🔴 Alta
- **Labels:** `integração` `dashboard` `alertas` `prioridade: alta`
- **Requisitos:** RF01 a RF07
- **Depende de:** INT03, BE09, BE10, BE11, BE15

**Descrição**
Fazer os cards, gráficos, últimas transações, metas e alertas do Dashboard usarem a API.

**Regras de negócio**
- RN01.1 a RN07.5.

**Critérios de aceite**
- [ ] Cards usam `/api/dashboard/summary`; gráficos usam `/evolution` e `/expenses-by-category`; últimas transações usam `/recent`
- [ ] Metas usam `/api/goals?status=active`
- [ ] Alertas usam `/api/alerts`, e "Dispensar" usa `POST /api/alerts/:key/dismiss`
- [ ] Depois de qualquer alteração (transação, aporte, conta ou orçamento), os blocos afetados buscam os dados de novo (RN01.3)
- [ ] Os blocos carregam em paralelo, e um que falha não derruba os outros

---

## INT05 · Integrar metas e aportes

- **Milestone:** M7 · **Prioridade:** 🔴 Alta
- **Labels:** `integração` `metas` `prioridade: alta`
- **Requisitos:** RF14, RF15, RF16, RF28
- **Depende de:** INT03, BE11, BE12

**Descrição**
Ligar a tela de metas, os aportes e os resgates à API.

**Regras de negócio**
- RN14.1 a RN16.2 e RN28.1 a RN28.5.

**Critérios de aceite**
- [ ] A lista, o formulário e a exclusão de metas usam `/api/goals`
- [ ] Aportes, resgates e histórico usam `/api/goals/:id/contributions`
- [ ] Progresso e status vêm calculados pela API
- [ ] Um aporte do saldo atualiza também o saldo e a lista de transações
- [ ] O erro de resgate maior que o acumulado aparece no formulário

---

## INT06 · Integrar orçamento e contas

- **Milestone:** M7 · **Prioridade:** 🟡 Média
- **Labels:** `integração` `orçamento` `contas` `prioridade: média`
- **Requisitos:** RF23 a RF27
- **Depende de:** INT03, BE13, BE14

**Descrição**
Ligar as telas de orçamento mensal e de contas a pagar e a receber à API.

**Regras de negócio**
- RN23.1 a RN27.2 e RN22.4.

**Critérios de aceite**
- [ ] O orçamento usa `GET` e `PUT /api/budgets/:month` e o `copy-previous`
- [ ] As contas usam `/api/bills`, `/api/bills/summary` e `/api/bills/:id/pay`
- [ ] Pagar uma conta atualiza a lista de contas, o saldo, as transações e os alertas
- [ ] Uma conta recorrente paga mostra a do mês seguinte sem recarregar a página

---

## INT07 · Integrar relatórios, exportação e insights

- **Milestone:** M7 · **Prioridade:** 🟡 Média
- **Labels:** `integração` `relatórios` `insights` `prioridade: média`
- **Requisitos:** RF17 a RF21
- **Depende de:** INT03, BE16, BE17

**Descrição**
Ligar os relatórios, a comparação e os insights à API, e conferir que a exportação usa os dados vindos dela.

**Regras de negócio**
- RN17.1 a RN21.6.

**Critérios de aceite**
- [ ] O relatório por categoria usa `/api/reports/categories`; a comparação usa `/api/reports/compare`
- [ ] Os insights (relatórios e dashboard) usam `/api/insights`
- [ ] PDF e CSV exportados contêm os mesmos dados que a API devolveu para os filtros aplicados (RN20.2)
- [ ] Para exportar a lista de transações do período, todas as páginas são buscadas (não só a primeira)

---

## INF02 · Deploy na Vercel

- **Milestone:** M7 · **Prioridade:** 🔴 Alta
- **Labels:** `infra` `prioridade: alta`
- **Requisitos:** — (stack do PDF: Vercel)
- **Depende de:** INT01, BE01, BE02

**Descrição**
Publicar o frontend, o backend e o banco de dados em produção.

**Regras de negócio**
- Segredos (`JWT_SECRET`, `DATABASE_URL`) ficam só nas variáveis de ambiente da Vercel, nunca no repositório.

**Critérios de aceite**
- [ ] PostgreSQL gerenciado criado (Neon, Supabase ou Vercel Postgres), com conexão via pooling para funções serverless
- [ ] Projeto do backend na Vercel: Express exportado como função serverless (`api/index.js`), com `prisma generate` e `prisma migrate deploy` no build
- [ ] Projeto do frontend na Vercel, com `vercel.json` redirecionando todas as rotas para `index.html` (React Router)
- [ ] Variáveis de ambiente configuradas: `VITE_API_URL`, `VITE_USE_MOCK=false`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` e `FRONTEND_URL`
- [ ] CORS do backend liberado só para o endereço do frontend em produção
- [ ] Seed das categorias padrão rodado em produção
- [ ] Teste rápido em produção: cadastro, login, criar transação, ver dashboard
- [ ] Deploys de prévia para pull requests funcionando

---

## QA01 · Teste completo do sistema

- **Milestone:** M7 · **Prioridade:** 🟡 Média
- **Labels:** `teste` `prioridade: média`
- **Requisitos:** RF01 a RF30
- **Depende de:** INT02 a INT07, INF02

**Descrição**
Testar manualmente todos os requisitos no ambiente publicado, usando um roteiro, e abrir issues para os problemas encontrados.

**Regras de negócio**
- O MVP só é considerado entregue com todos os 30 requisitos aprovados.

**Critérios de aceite**
- [ ] Roteiro em `docs/qa/roteiro.md`, com pelo menos um caso por requisito (RF01 a RF30)
- [ ] Todos os casos executados em produção, no computador e no celular
- [ ] Testado nos navegadores Chrome, Firefox e Safari (ou Edge)
- [ ] Cada falha registrada como issue com a label `bug`
- [ ] Nenhum bug de prioridade alta aberto no fim

---

## DOC01 · README do projeto

- **Milestone:** M7 · **Prioridade:** 🟢 Baixa
- **Labels:** `docs` `prioridade: baixa`
- **Requisitos:** —
- **Depende de:** INF02

**Descrição**
Escrever o README principal com o que é o projeto, como rodar e como publicar.

**Regras de negócio**
- Uma pessoa nova consegue rodar o projeto seguindo só o README.

**Critérios de aceite**
- [ ] Descrição do Finova, link do sistema publicado e capturas de tela
- [ ] Stack usada e motivo de cada escolha (resumo da tabela do PDF)
- [ ] Como rodar o frontend com mocks, o backend com Docker e os dois juntos
- [ ] Tabela de variáveis de ambiente do frontend e do backend
- [ ] Scripts disponíveis (dev, build, test, lint, migrate, seed)
- [ ] Estrutura de pastas e visão geral da arquitetura
- [ ] Lista das rotas da API
- [ ] Links para o backlog (`docs/backlog`) e os requisitos
