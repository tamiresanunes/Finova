# M1 – Fundação do Frontend

Objetivo: deixar pronta a base em que todas as telas serão construídas: projeto, visual, layout, dados simulados, regras de cálculo e login simulado.

---

## FE01 · Criar o projeto frontend com Vite, React e React Router

- **Milestone:** M1 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `infra` `prioridade: alta`
- **Requisitos:** — (stack do PDF)
- **Depende de:** —

**Descrição**
Criar o projeto React em `frontend/` usando Vite e JavaScript, com React Router, padrão de código e estrutura de pastas definidos.

**Regras de negócio**
- A linguagem é JavaScript, sem TypeScript (stack do PDF).
- A estilização é feita com CSS puro, sem biblioteca de estilos (stack do PDF).

**Critérios de aceite**
- [ ] Projeto criado em `frontend/` com Vite + React em JavaScript
- [ ] React Router instalado
- [ ] Pastas criadas: `src/components`, `src/pages`, `src/layouts`, `src/services`, `src/store`, `src/utils/finance`, `src/styles`, `src/mocks`
- [ ] ESLint e Prettier configurados, e `npm run lint` roda sem erros
- [ ] Os scripts `dev`, `build`, `preview`, `lint` e `test` funcionam
- [ ] Arquivos `.gitignore` e `.env.example` criados (com `VITE_USE_MOCK` e `VITE_API_URL`)

---

## FE02 · Design system: cores, tipografia e estilos globais

- **Milestone:** M1 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `design-system` `prioridade: alta`
- **Requisitos:** — (paleta e tipografia do PDF)
- **Depende de:** FE01

**Descrição**
Transformar a paleta de cores e a tabela de tipografia do PDF em variáveis CSS e classes reutilizáveis.

**Regras de negócio**
- As cores seguem exatamente a paleta do PDF:

| Token | Hex |
|---|---|
| `--color-primary` | #6B3F45 |
| `--color-primary-dark` | #452A2F |
| `--color-accent` | #B8797B |
| `--color-bg` | #F7F4EF |
| `--color-bg-secondary` | #E9E2D9 |
| `--color-card` | #FFFDF9 |
| `--color-text` | #292627 |
| `--color-text-secondary` | #756C69 |
| `--color-border` | #D8D0CA |

- A tipografia segue a tabela do PDF: Newsreader para valores principais e títulos; Plus Jakarta Sans para o resto, nos tamanhos e pesos indicados.

**Critérios de aceite**
- [ ] As 9 cores da paleta existem como variáveis CSS em `src/styles/tokens.css`
- [ ] Cores semânticas criadas e harmonizadas com a paleta: sucesso (receita), erro (despesa/crítico), aviso (atenção) e informação
- [ ] Fontes Newsreader e Plus Jakarta Sans carregadas do Google Fonts
- [ ] Os 13 estilos de texto do PDF existem como classes: display, título de página, título de seção, subtítulo, título de card, texto principal, texto secundário, label, botão, tabela, cabeçalho de tabela, valor em destaque e caption
- [ ] Escalas de espaçamento, bordas arredondadas e sombras definidas
- [ ] Reset CSS e estilos globais aplicados (`body` com fundo marfim e texto grafite)
- [ ] Contraste de texto principal e secundário sobre os fundos atende WCAG AA

---

## FE03 · Componentes base de interface

- **Milestone:** M1 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `design-system` `prioridade: alta`
- **Requisitos:** —
- **Depende de:** FE02

**Descrição**
Criar os componentes reutilizados em todas as telas, usando os tokens do FE02.

**Regras de negócio**
- Valores em dinheiro são sempre exibidos em BRL, no formato `R$ 1.234,56`.
- Datas são exibidas em pt-BR, no formato `dd/mm/aaaa`.

**Critérios de aceite**
- [ ] `Button`: variações primária, secundária, discreta e perigo; estados carregando e desabilitado
- [ ] `Input`, `Select`, `DateInput` e `Textarea`, com label e mensagem de erro
- [ ] `MoneyInput`: digita e formata em BRL e devolve um número
- [ ] `Card`, com título opcional
- [ ] `Table`: cabeçalho que ordena ao clicar e linhas com ações
- [ ] `Badge` para status, nas cores semânticas
- [ ] `ProgressBar`, com percentual
- [ ] `Modal` e `ConfirmDialog`: fecham com Esc e mantêm o foco dentro
- [ ] `Toast` para mensagens de sucesso e erro
- [ ] `EmptyState`, `Spinner` e `Skeleton`
- [ ] Funções `formatCurrency` e `formatDate` em `src/utils/format.js`

---

## FE04 · Layout da aplicação e rotas

- **Milestone:** M1 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `auth` `prioridade: alta`
- **Requisitos:** RF30 (parcial: rotas protegidas)
- **Depende de:** FE03

**Descrição**
Criar a estrutura de navegação: menu lateral, cabeçalho, as rotas de todas as páginas e o bloqueio de páginas para quem não está logado.

**Regras de negócio**
- RN30.2: Só usuários logados acessam as páginas internas.

**Critérios de aceite**
- [ ] `AuthLayout` (telas de login e cadastro) e `AppLayout` (menu lateral + cabeçalho)
- [ ] Rotas criadas: `/login`, `/cadastro`, `/` (Dashboard), `/transacoes`, `/metas`, `/orcamento`, `/contas`, `/relatorios`, `/configuracoes/categorias`
- [ ] `PrivateRoute` manda para `/login` quem não está logado
- [ ] Usuário logado que abre `/login` vai para o Dashboard
- [ ] O item do menu da página atual fica destacado
- [ ] O cabeçalho mostra o nome do usuário e o botão "Sair"
- [ ] Página 404 com link para o Dashboard

---

## FE05 · Camada de dados simulados (mock)

- **Milestone:** M1 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `mock` `prioridade: alta`
- **Requisitos:** base para todos; RN01.3 e RN09.1
- **Depende de:** FE01

**Descrição**
Criar serviços que imitam a API futura. As telas só chamam esses serviços, nunca os dados direto. Na integração (M7), basta trocar a implementação dos serviços.

**Regras de negócio**
- RN01.3 e RN09.1: qualquer alteração de dados atualiza automaticamente todas as telas que os usam.

**Critérios de aceite**
- [ ] Um serviço por área (`authService`, `transactionService`, `categoryService`, `goalService`, `budgetService`, `billService`, `alertService`, `reportService`, `insightService`), com funções assíncronas
- [ ] Formato de entrada e saída de cada função documentado (JSDoc); ele será o mesmo da API
- [ ] Estado global com Context + `useReducer`: mudanças aparecem na hora em todas as telas
- [ ] Dados salvos no `localStorage`, com uma opção para restaurar os dados iniciais
- [ ] Atraso simulado de cerca de 300 ms e possibilidade de simular erro (para testar o FE28)
- [ ] Dados iniciais: 6 meses de transações variadas, categorias padrão, 3 metas com aportes, orçamento do mês atual e contas a pagar e a receber (incluindo vencidas e recorrentes)
- [ ] Categorias padrão — Receitas: Salário, Freelance, Vendas, Outras receitas. Despesas: Moradia, Alimentação, Transporte, Saúde, Educação, Lazer, Assinaturas, Impostos, Outras despesas. Do sistema: Metas/Reserva
- [ ] A variável `VITE_USE_MOCK=true` ativa os mocks

---

## FE06 · Funções de cálculo financeiro com testes

- **Milestone:** M1 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `teste` `prioridade: alta`
- **Requisitos:** RF01, RF02, RF04, RF06, RF15, RF16, RF24, RF26, RF28 (regras de cálculo)
- **Depende de:** FE01

**Descrição**
Escrever em `src/utils/finance/` as funções puras que fazem os cálculos do sistema, com testes unitários. Depois, essas mesmas regras serão levadas para o backend.

**Regras de negócio**
- RN01.2: saldo = soma das receitas − soma das despesas.
- RN02.1 e RN02.2: totais do mês consideram só o mês selecionado, com receitas e despesas separadas.
- RN04.1 a RN04.3: gastos por categoria somam só despesas e excluem "Metas/Reserva".
- RN06.1 e RN15.1: progresso = valor acumulado ÷ valor alvo, em percentual (limitado a 100%).
- RN16.1 e RN16.2: status da meta — Concluída (acumulado ≥ alvo); Atrasada (prazo passou sem concluir, ou progresso mais de 10 p.p. abaixo do esperado); Em dia (nos demais casos).
- RN24.1 e RN24.2: orçamento — Dentro do limite (< 80%), Próximo do limite (80% a 100%), Estourado (> 100%).
- RN26.2: status da conta — Pendente, Vencida ou Paga/Recebida.
- RN28.1: acumulado da meta = soma dos aportes, com resgates negativos.

**Critérios de aceite**
- [ ] Vitest configurado
- [ ] Funções `calcBalance`, `calcMonthTotals`, `calcExpensesByCategory`, `calcBalanceEvolution`, `calcGoalProgress`, `calcGoalStatus`, `calcBudgetUsage`, `calcBillStatus` e `calcGoalAccumulated`
- [ ] Todas recebem a data atual como parâmetro, para os testes não dependerem do relógio
- [ ] Testes cobrem os casos normais e os limites (exatamente 80%, exatamente 100%, vence hoje, meta sem aportes, lista vazia)
- [ ] `npm run test` passa

---

## FE07 · Telas de login e cadastro (simulados)

- **Milestone:** M1 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `auth` `mock` `novo-requisito` `prioridade: alta`
- **Requisitos:** RF29, RF30
- **Depende de:** FE03, FE04, FE05

**Descrição**
Criar as telas de login e cadastro, ligadas ao `authService` simulado.

**Regras de negócio**
- RN29.1: o cadastro pede nome, e-mail e senha.
- RN29.2: cada e-mail só pode ser usado uma vez.
- RN29.3: a senha tem no mínimo 8 caracteres.
- RN30.1: o login é feito com e-mail e senha e gera um token (falso, no mock).

**Critérios de aceite**
- [ ] Tela de cadastro com nome, e-mail, senha e confirmação de senha
- [ ] Erros aparecem abaixo de cada campo: obrigatório, e-mail inválido, senha curta, senhas diferentes
- [ ] Cadastro com e-mail já usado mostra "Este e-mail já está cadastrado"
- [ ] Tela de login com e-mail e senha; dados errados mostram uma mensagem genérica, sem dizer qual campo está errado
- [ ] Login ou cadastro com sucesso levam ao Dashboard
- [ ] "Sair" apaga a sessão e volta para `/login`
- [ ] A sessão continua após recarregar a página
- [ ] O botão mostra "carregando" enquanto a requisição acontece

---

## INF01 · Integração contínua (CI) com GitHub Actions

- **Milestone:** M1 · **Prioridade:** 🟡 Média
- **Labels:** `infra` `teste` `prioridade: média`
- **Requisitos:** —
- **Depende de:** FE01

**Descrição**
Rodar lint, testes e build automaticamente a cada pull request, para evitar que algo quebrado entre na `main`.

**Regras de negócio**
- Um pull request só deve ser mesclado com o CI aprovado.

**Critérios de aceite**
- [ ] Workflow `.github/workflows/ci.yml` roda em push e pull request para a `main`
- [ ] Job do frontend: instala dependências, roda `lint`, `test` e `build`
- [ ] O workflow está pronto para receber o job do backend (adicionado no BE08)
- [ ] Proteção da branch `main` exigindo o CI aprovado (configurar no GitHub)
