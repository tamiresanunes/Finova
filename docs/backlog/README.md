# Backlog do Finova

Este backlog organiza o desenvolvimento do MVP em **7 milestones** e **57 issues**.
A ordem é: primeiro o frontend com dados simulados (mock), depois o backend, e por último a integração e o deploy.

## Milestones

| Milestone | Objetivo | Issues | Arquivo |
|---|---|---|---|
| **M1 – Fundação do Frontend** | Projeto, design system, layout, camada de dados mock, cálculos e login simulado | 8 | [M1](M1-fundacao-frontend.md) |
| **M2 – Frontend: Transações e Dashboard** | CRUD de transações, listagem completa e dashboard | 8 | [M2](M2-frontend-transacoes-dashboard.md) |
| **M3 – Frontend: Metas, Orçamento e Contas** | Metas com aportes, orçamento mensal, contas e alertas | 7 | [M3](M3-frontend-metas-orcamento-contas.md) |
| **M4 – Frontend: Relatórios e Acabamento** | Relatórios, exportação, insights, categorias, estados e responsividade | 7 | [M4](M4-frontend-relatorios-acabamento.md) |
| **M5 – Backend: Fundação e Transações** | API, banco, autenticação, categorias, transações e testes | 8 | [M5](M5-backend-fundacao-transacoes.md) |
| **M6 – Backend: Módulos e Análises** | Dashboard, metas, orçamento, contas, alertas, relatórios e insights | 9 | [M6](M6-backend-modulos-analises.md) |
| **M7 – Integração e Deploy** | Trocar os mocks pela API, publicar, testar e documentar | 10 | [M7](M7-integracao-deploy.md) |

Ao fim do M4, o app inteiro funciona no navegador com dados simulados e já pode ser apresentado.
O M5 pode começar antes do M4 terminar, se houver mais de uma pessoa no projeto.

## Labels

| Grupo | Labels |
|---|---|
| Camada | `frontend`, `backend`, `integração`, `infra`, `teste`, `docs` |
| Área | `auth`, `design-system`, `dashboard`, `transações`, `metas`, `orçamento`, `contas`, `alertas`, `relatórios`, `insights`, `categorias` |
| Prioridade | `prioridade: alta`, `prioridade: média`, `prioridade: baixa` |
| Outros | `mock` (usa dados simulados), `novo-requisito` (requisito fora do PDF original) |

## Prioridade

| Prioridade | Significado |
|---|---|
| 🔴 Alta | Bloqueia outras issues ou é parte central do MVP |
| 🟡 Média | Funcionalidade do MVP que não bloqueia outras |
| 🟢 Baixa | Complemento; pode ficar para o fim do milestone |

## Formato de cada issue

Cada issue tem: título, milestone, prioridade, labels, requisitos (RF), dependências, descrição, regras de negócio (RN) e critérios de aceite em checklist.

## Rastreabilidade: requisito → issues

Todos os 30 requisitos têm pelo menos uma issue de frontend, uma de backend e uma de integração.
A única exceção é o RF20 (exportação), feito só no frontend (veja as decisões abaixo).

| Requisito | Frontend | Backend | Integração |
|---|---|---|---|
| RF01 – Resumo financeiro | FE12 | BE09 | INT04 |
| RF02 – Receitas e despesas do mês | FE12 | BE09 | INT04 |
| RF03 – Evolução financeira | FE13 | BE10 | INT04 |
| RF04 – Gastos por categoria | FE14 | BE10 | INT04 |
| RF05 – Últimas transações | FE15 | BE10 | INT04 |
| RF06 – Progresso das metas no dashboard | FE15 | BE11 | INT04 |
| RF07 – Alertas financeiros | FE22 | BE15 | INT04 |
| RF08 – Cadastrar transações | FE08 | BE06 | INT03 |
| RF09 – Editar transações | FE08 | BE06 | INT03 |
| RF10 – Lista de transações | FE10 | BE07 | INT03 |
| RF11 – Filtrar transações | FE11 | BE07 | INT03 |
| RF12 – Pesquisar transações | FE11 | BE07 | INT03 |
| RF13 – Ordenar transações | FE11 | BE07 | INT03 |
| RF14 – Criar metas | FE16 | BE11 | INT05 |
| RF15 – Progresso da meta | FE16 | BE11 | INT05 |
| RF16 – Status das metas | FE16 | BE11 | INT05 |
| RF17 – Relatórios por categoria | FE23 | BE16 | INT07 |
| RF18 – Comparar períodos | FE24 | BE16 | INT07 |
| RF19 – Filtrar relatórios | FE23 | BE16 | INT07 |
| RF20 – Exportar relatórios | FE25 | — | INT07 |
| RF21 – Insights | FE26 | BE17 | INT07 |
| RF22 – Excluir transação 🆕 | FE09 | BE06 | INT03 |
| RF23 – Definir orçamento 🆕 | FE18 | BE13 | INT06 |
| RF24 – Acompanhar orçamento 🆕 | FE19 | BE13 | INT06 |
| RF25 – Cadastrar contas 🆕 | FE20 | BE14 | INT06 |
| RF26 – Marcar conta como paga 🆕 | FE21 | BE14 | INT06 |
| RF27 – Visualizar contas 🆕 | FE21 | BE14 | INT06 |
| RF28 – Aportes em metas 🆕 | FE17 | BE12 | INT05 |
| RF29 – Cadastrar usuário 🆕 | FE07 | BE03 | INT02 |
| RF30 – Entrar e sair 🆕 | FE07 | BE03, BE04 | INT02 |

## Rastreabilidade: tecnologias e design do PDF → issues

| Item do PDF | Issue |
|---|---|
| React, Vite, React Router, JavaScript | FE01, FE04 |
| CSS puro | FE02 |
| Paleta de cores e tipografia | FE02 |
| Recharts | FE13, FE14, FE24 |
| Node.js, Express | BE01 |
| Prisma, PostgreSQL | BE02 |
| JWT, bcrypt | BE03, BE04 |
| Vercel | INF02 |

## Itens sem requisito no PDF, mas necessários

| Issue | Motivo |
|---|---|
| FE05 – Camada de dados mock | Permite fazer o frontend antes do backend e trocar depois sem reescrever telas |
| FE06 – Funções de cálculo | Concentra as regras (saldo, progresso, status) num lugar testável, que depois é levado ao backend |
| FE27, BE05 – Categorias | Toda transação exige categoria (RN08.1) |
| FE28, FE29 – Estados e responsividade | Qualidade básica de interface |
| INF01, BE08 – CI e testes | Evita regressões |
| QA01, DOC01 – Testes finais e README | Entrega do MVP |

## Decisões tomadas (revisar se discordar)

1. **Estrutura do repositório:** um único repositório com as pastas `frontend/` e `backend/`.
2. **Valores em dinheiro:** `Decimal(12,2)` no banco. Na tela, formatados em BRL com `Intl.NumberFormat('pt-BR')`.
3. **Exportação (RF20) no frontend:** o CSV é gerado no navegador e o PDF com `jsPDF` + `jspdf-autotable`. Os dados exportados são os mesmos já filtrados na tela (RN20.2), e isso evita gerar PDF dentro de função serverless na Vercel.
4. **Bibliotecas fora da lista do PDF:** `jsPDF` (exportação), `Vitest` e `supertest` (testes). Todas são de apoio e não mudam a stack principal.
5. **Status "Atrasada" da meta:** a meta fica Atrasada quando o prazo passou sem concluir, ou quando o progresso real está mais de 10 pontos percentuais abaixo do esperado para a data. Progresso esperado = tempo decorrido ÷ tempo total da meta.
6. **Cores semânticas:** o PDF não define cores de sucesso, erro e aviso (para receitas, despesas e alertas). Elas são criadas no FE02, harmonizando com a paleta.
7. **Excluir uma meta:** as transações dos aportes continuam existindo (foram movimentações reais) e só perdem o vínculo com a meta. O usuário é avisado antes de confirmar.
8. **Conta recorrente:** ao marcar como paga, o sistema cria a conta do mês seguinte.
9. **Banco na Vercel:** PostgreSQL gerenciado (Neon, Supabase ou Vercel Postgres) com conexão via pooling, por causa das funções serverless.
