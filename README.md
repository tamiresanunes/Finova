# Finova

Aplicação web de finanças pessoais. O Finova ajuda a pessoa a registrar receitas e despesas, entender para onde vai o dinheiro, planejar o mês e acompanhar objetivos de economia.

> **Situação atual:** o frontend está completo e funciona no navegador com **dados simulados** (milestones M1 a M4). O backend (Node.js, Express, Prisma e PostgreSQL) e a integração com ele são as próximas etapas (M5 a M7).

## O que o Finova faz

| Área              | Funcionalidades                                                                                                                                                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Conta**         | Cadastro, login, saída e pedido de nova senha. A sessão continua ao recarregar a página.                                                                                                                                                                                 |
| **Dashboard**     | Saldo atual, receitas e despesas do mês com a variação em relação ao mês anterior, progresso das metas, gráficos de receitas vs despesas, evolução do saldo e gastos por categoria, últimas transações, alertas e insights. Um seletor de mês vale para todos os blocos. |
| **Transações**    | Cadastrar, editar e excluir receitas e despesas. Tabela com paginação, filtros (período, categorias, tipo e faixa de valores), busca sem diferenciar acentos e ordenação. Os filtros ficam na URL.                                                                       |
| **Metas**         | Criar, editar e excluir metas com valor alvo e prazo. Aportes e resgates (do saldo ou manuais), histórico e status automático: Em dia, Atrasada ou Concluída.                                                                                                            |
| **Orçamento**     | Limite de gasto por categoria em cada mês, cópia do mês anterior e acompanhamento: quanto já foi gasto, porcentagem e status (Dentro do limite, Próximo do limite ou Estourado).                                                                                         |
| **Contas**        | Contas a pagar e a receber, com vencimento e opção de repetir todo mês. Status (Pendente, Vencida ou Paga), totais e a ação "Marcar como paga", que lança a transação e cria a conta do mês seguinte.                                                                    |
| **Alertas**       | Gerados a partir dos dados: orçamento estourado ou perto do limite, conta vencida ou vencendo, saldo que vai ficar negativo, mês no vermelho, meta em risco e gasto fora do padrão. Sino no topo com a quantidade e opção de dispensar.                                  |
| **Relatórios**    | Receitas e despesas por categoria em qualquer período, comparação de 2 a 6 meses com a variação de cada indicador, insights automáticos e exportação em PDF e CSV.                                                                                                       |
| **Configurações** | Preferências salvas na conta: ligar ou desligar alertas de gasto alto e lembretes de metas, animações, ocultar saldos no Dashboard, resumo semanal e backup automático. Também dá acesso às categorias.                                                                  |
| **Perfil**        | Nome, e-mail, telefone e cidade, com validação. O nome novo aparece na hora no resto do sistema.                                                                                                                                                                         |

## Tecnologias

**Frontend (pronto)**

- [React 19](https://react.dev) + [Vite](https://vite.dev), em JavaScript
- [React Router](https://reactrouter.com) para as rotas
- CSS puro com design tokens (cores, tipografia e espaçamentos em variáveis CSS)
- [Recharts](https://recharts.org) para os gráficos
- [jsPDF](https://github.com/parallax/jsPDF) + jspdf-autotable para exportar PDF
- [Vitest](https://vitest.dev) + [Testing Library](https://testing-library.com) para os testes
- ESLint e Prettier

**Backend (em desenvolvimento)**

- Node.js + [Express 5](https://expressjs.com), em JavaScript
- Prisma + PostgreSQL
- Autenticação com JWT e senhas com bcrypt
- Publicação na Vercel

## Como rodar

Requisitos: [Node.js](https://nodejs.org) 20 ou mais recente.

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

Os outros comandos (testes, lint, build) estão no [README do frontend](frontend/README.md).

A API roda à parte; veja o [README do backend](backend/README.md). A publicação na Vercel (dois projetos, um para a API e outro para o frontend) está descrita no [README do backend](backend/README.md#publicação-na-vercel) e no [do frontend](frontend/README.md#publicação-na-vercel).

Em produção: o app fica em https://finova-frontend-six.vercel.app e a API em https://finova-api-peach.vercel.app/api.

## Como o sistema está organizado

```
Finova/
├── backend/        # API em Node + Express
├── docs/backlog/   # Requisitos, regras de negócio e as 57 issues, divididas em 7 milestones
└── frontend/       # Aplicação React
```

O frontend foi feito para trocar os dados simulados pela API real sem reescrever as telas:

```
Telas (pages/)  →  Estado global (store/)  →  Serviços (services/)  →  Banco simulado (mocks/)
                                                                     ↘  API real (na M7)
```

- **Serviços (`src/services/`):** um por área (transações, metas, orçamento, contas, alertas, relatórios...). Cada função tem o mesmo formato de entrada e saída que a API vai ter. Hoje eles leem e gravam num banco simulado no `localStorage`; na integração, muda só a implementação deles.
- **Estado global (`src/store/`):** guarda os dados do usuário. Qualquer alteração recarrega os dados, então todas as telas mudam juntas.
- **Regras de cálculo (`src/utils/finance/`):** funções puras e testadas para saldo, totais do mês, status de metas, orçamento e contas, alertas, relatórios e insights. O backend vai usar as mesmas regras.

## Principais regras de negócio

- **Saldo** = soma das receitas − soma das despesas, de todas as transações.
- **Aportes em metas:** o aporte "do saldo" lança uma despesa na categoria "Metas/Reserva"; o resgate lança uma receita. Essa categoria não entra nos gráficos de gastos, no orçamento nem nos relatórios, porque é dinheiro guardado, e não gasto.
- **Meta atrasada:** o prazo passou sem concluir, ou o progresso está mais de 10 pontos percentuais abaixo do esperado para a data.
- **Orçamento:** Dentro do limite (< 80%), Próximo do limite (80% a 100%) e Estourado (> 100%).
- **Conta recorrente:** ao ser paga, a conta do mês seguinte é criada automaticamente.
- **Alerta dispensado** não volta no mesmo mês.
- **Insights** só aparecem quando há dados suficientes. Uma variação só vira insight se for de pelo menos 15% e R$ 50. São no máximo 5, os de maior impacto em reais primeiro.

As regras completas, com os requisitos (RF) e as regras de negócio (RN) de cada funcionalidade, estão em [docs/backlog](docs/backlog/README.md).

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
| M5        | Backend: API, banco, autenticação, categorias e transações                              | Em andamento |
| M6        | Backend: Dashboard, metas, orçamento, contas, alertas, relatórios e insights            | Planejada    |
| M7        | Integração, publicação e documentação final                                             | Planejada    |
