# M6 – Backend: Módulos e Análises

Objetivo: rotas da API para dashboard, metas, aportes, orçamento, contas, alertas, relatórios e insights. As regras de cálculo ficam em `src/rules/`, usando as mesmas definições do FE06, FE22 e FE26. Cada issue inclui os próprios testes (BE08).

---

## BE09 · API do dashboard: saldo e totais do mês

- **Milestone:** M6 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `dashboard` `prioridade: alta`
- **Requisitos:** RF01, RF02
- **Depende de:** BE06

**Descrição**
Rota que devolve o saldo atual e os totais de receitas e despesas do mês escolhido.

**Regras de negócio**
- RN01.1 e RN01.2: saldo consolidado = soma de todas as entradas − soma de todas as saídas.
- RN01.3: calculado na hora, então reflete qualquer alteração.
- RN02.1 e RN02.2: receitas e despesas separadas, só do mês escolhido.

**Critérios de aceite**
- [ ] `GET /api/dashboard/summary?month=AAAA-MM` (padrão: mês atual) → `{ balance, monthIncome, monthExpense, month }`
- [ ] Cálculo feito com somas no banco (`groupBy`/`aggregate`), sem carregar todas as transações
- [ ] Mês inválido → 400
- [ ] Testes com transações em meses diferentes e saldo negativo

---

## BE10 · API do dashboard: evolução, gastos por categoria e últimas transações

- **Milestone:** M6 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `dashboard` `prioridade: alta`
- **Requisitos:** RF03, RF04, RF05
- **Depende de:** BE09

**Descrição**
Rotas com os dados dos gráficos e da lista de últimas transações do Dashboard.

**Regras de negócio**
- RN03.1 e RN03.2: evolução calculada a partir das transações, no período pedido.
- RN04.1 a RN04.3: só despesas, somadas por categoria, sem "Metas/Reserva".
- RN05.1 e RN05.2: mais recentes primeiro, em quantidade limitada.

**Critérios de aceite**
- [ ] `GET /api/dashboard/evolution?from=AAAA-MM&to=AAAA-MM` → lista mensal `{ month, income, expense, balance }`, com o saldo acumulado considerando tudo o que veio antes do período
- [ ] Meses sem transações aparecem com zeros
- [ ] `GET /api/dashboard/expenses-by-category?month=AAAA-MM` → `[{ categoryId, name, color, total, percent }]`, do maior para o menor
- [ ] `GET /api/dashboard/recent?limit=5` (máximo 20)
- [ ] Testes confirmando que receitas e "Metas/Reserva" ficam fora dos gastos por categoria

---

## BE11 · API de metas com progresso e status

- **Milestone:** M6 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `metas` `prioridade: alta`
- **Requisitos:** RF06, RF14, RF15, RF16
- **Depende de:** BE04

**Descrição**
Rotas para criar, listar, editar e excluir metas. Cada meta vem com valor acumulado, progresso e status já calculados.

**Regras de negócio**
- RN14.1 e RN14.2: nome, valor alvo (> 0) e prazo obrigatórios.
- RN06.1 e RN15.1: progresso = acumulado ÷ alvo, em %.
- RN16.1 e RN16.2: status calculado como no FE06 (Concluída, Atrasada ou Em dia).
- RN06.2: o dashboard pede só as metas ativas.

**Critérios de aceite**
- [ ] `GET /api/goals?status=active|completed|all`, `POST /api/goals`, `GET /api/goals/:id`, `PUT /api/goals/:id` e `DELETE /api/goals/:id`
- [ ] Cada meta vem com `accumulated`, `progressPercent`, `remaining`, `expectedProgressPercent` e `status`
- [ ] `POST` aceita `initialAmount` opcional, que vira um aporte manual
- [ ] Ao criar, prazo no passado → 400
- [ ] Excluir a meta remove os aportes, mas mantém as transações (só desfaz o vínculo)
- [ ] Testes de cada status, incluindo os casos limite

---

## BE12 · API de aportes e resgates em metas

- **Milestone:** M6 · **Prioridade:** 🔴 Alta
- **Labels:** `backend` `metas` `transações` `novo-requisito` `prioridade: alta`
- **Requisitos:** RF28
- **Depende de:** BE06, BE11

**Descrição**
Rotas para registrar aportes (manuais ou do saldo) e resgates, criando as transações ligadas quando necessário.

**Regras de negócio**
- RN28.1: o acumulado é a soma dos aportes.
- RN28.2: o aporte manual não cria transação; o aporte do saldo cria uma Saída em "Metas/Reserva".
- RN28.3: o resgate guarda um valor negativo e cria uma Entrada em "Metas/Reserva".
- RN28.4: a transação e o aporte ficam sempre coerentes (garantido também no BE06).
- RN28.5: a meta é Concluída quando o acumulado chega ao alvo.

**Critérios de aceite**
- [ ] `GET /api/goals/:id/contributions` → histórico, do mais recente para o mais antigo
- [ ] `POST /api/goals/:id/contributions` com `{ kind: "APORTE"|"RESGATE", amount, date, source: "MANUAL"|"TRANSACAO" }`
- [ ] Resgate maior que o acumulado → 400
- [ ] Aporte ou resgate do saldo cria a transação e o aporte numa única operação no banco
- [ ] `DELETE /api/goals/:id/contributions/:contributionId` também exclui a transação ligada
- [ ] Testes: aporte manual não muda o saldo; aporte do saldo diminui o saldo; resgate aumenta o saldo

---

## BE13 · API de orçamento mensal

- **Milestone:** M6 · **Prioridade:** 🟡 Média
- **Labels:** `backend` `orçamento` `novo-requisito` `prioridade: média`
- **Requisitos:** RF23, RF24
- **Depende de:** BE06

**Descrição**
Rotas para definir, copiar e acompanhar o orçamento mensal por categoria.

**Regras de negócio**
- RN23.1 a RN23.3: limite > 0, só categorias de despesa, um por categoria e mês, cópia do mês anterior.
- RN24.1 a RN24.3: gasto, limite, %, status por categoria, e o total do mês.

**Critérios de aceite**
- [ ] `GET /api/budgets?month=AAAA-MM` → `{ items: [{ category, limit, spent, percent, status }], totals: { limit, spent, remaining, percent }, unbudgeted: [{ category, spent }] }`
- [ ] `PUT /api/budgets/:month` salva todos os limites do mês de uma vez (cria, atualiza e remove)
- [ ] `POST /api/budgets/:month/copy-previous`; se o mês anterior não tem orçamento → 404
- [ ] Categoria de receita ou "Metas/Reserva" → 400
- [ ] Testes de status nos limites (79,99%, 80%, 100% e 100,01%)

---

## BE14 · API de contas a pagar e a receber

- **Milestone:** M6 · **Prioridade:** 🟡 Média
- **Labels:** `backend` `contas` `transações` `novo-requisito` `prioridade: média`
- **Requisitos:** RF25, RF26, RF27
- **Depende de:** BE06

**Descrição**
Rotas para criar, listar, editar e excluir contas, e para marcá-las como pagas ou recebidas, criando a transação e a próxima conta recorrente.

**Regras de negócio**
- RN25.1 a RN25.3: campos obrigatórios, valor > 0 e recorrência mensal.
- RN26.1: pagar cria uma Saída; receber cria uma Entrada.
- RN26.2: status calculado — Pendente, Vencida ou Paga/Recebida.
- RN27.1 e RN27.2: filtros por status e tipo, ordem pelo vencimento.
- RN22.4: excluir a transação do pagamento faz a conta voltar para Pendente (feito no BE06).

**Critérios de aceite**
- [ ] `GET /api/bills?type=&status=` (ordem por `dueDate` crescente), `POST`, `PUT /:id` e `DELETE /:id`
- [ ] Cada conta vem com `status` calculado e `daysUntilDue`
- [ ] `GET /api/bills/summary` → totais a pagar pendente, a receber pendente e vencido
- [ ] `POST /api/bills/:id/pay` com `{ paidAt, amount }` cria a transação, preenche `paidAt` e `transactionId` e, se a conta for recorrente, cria a do mês seguinte (vencimento no dia 31 vira o último dia de meses mais curtos) — tudo numa única operação no banco
- [ ] Pagar uma conta já paga → 409
- [ ] Excluir uma conta paga mantém a transação
- [ ] Testes para pagamento, recorrência e volta para Pendente

---

## BE15 · API de alertas

- **Milestone:** M6 · **Prioridade:** 🟡 Média
- **Labels:** `backend` `alertas` `prioridade: média`
- **Requisitos:** RF07
- **Depende de:** BE09, BE11, BE13, BE14

**Descrição**
Rota que calcula os alertas ativos do usuário na hora da consulta, e rota para dispensar um alerta.

**Regras de negócio**
- RN07.1 a RN07.5 e as 8 regras da tabela do FE22 (mesmos limites e níveis).

**Critérios de aceite**
- [ ] Cada regra é uma função própria em `src/rules/alerts/`
- [ ] `GET /api/alerts` → lista `{ key, rule, severity, title, message, link }`, com os críticos primeiro, sem os alertas dispensados
- [ ] `POST /api/alerts/:key/dismiss` → 204; o alerta não volta enquanto a chave for a mesma (a chave inclui o mês)
- [ ] Os alertas somem sozinhos quando a condição deixa de existir (são calculados na hora)
- [ ] Testes de cada regra, para o caso que dispara e o que não dispara
- [ ] Mesmo resultado que a função do frontend (FE22) para os mesmos dados

---

## BE16 · API de relatórios

- **Milestone:** M6 · **Prioridade:** 🟡 Média
- **Labels:** `backend` `relatórios` `prioridade: média`
- **Requisitos:** RF17, RF18, RF19
- **Depende de:** BE06

**Descrição**
Rotas com os dados do relatório por categoria e da comparação entre meses.

**Regras de negócio**
- RN17.1 e RN19.1: só o período escolhido, com qualquer intervalo de datas.
- RN18.1: os mesmos indicadores para todos os meses comparados.

**Critérios de aceite**
- [ ] `GET /api/reports/categories?from=AAAA-MM-DD&to=AAAA-MM-DD` → `{ totals: { income, expense, result }, expenses: [...], incomes: [...] }`, com total, % e quantidade por categoria
- [ ] `GET /api/reports/compare?months=AAAA-MM,AAAA-MM,...` (de 2 a 6 meses) → por mês: receitas, despesas, resultado, taxa de poupança e as 5 maiores categorias; mais a variação em relação ao mês anterior
- [ ] Data inicial depois da final, mais de 6 meses na comparação ou intervalo maior que 24 meses → 400
- [ ] Testes com períodos sem dados

---

## BE17 · API de insights

- **Milestone:** M6 · **Prioridade:** 🟢 Baixa
- **Labels:** `backend` `insights` `prioridade: baixa`
- **Requisitos:** RF21
- **Depende de:** BE11, BE16

**Descrição**
Rota que gera os insights do usuário na hora, a partir das transações e metas.

**Regras de negócio**
- RN21.1 a RN21.6 e os 7 tipos da tabela do FE26 (mesmos dados mínimos e limites).

**Critérios de aceite**
- [ ] Cada tipo de insight é uma função própria em `src/rules/insights/`
- [ ] `GET /api/insights?month=AAAA-MM&limit=5` → `{ type, title, message, impact }`, do maior impacto para o menor
- [ ] A rota só lê dados: não existe nenhuma escrita (RN21.3)
- [ ] Tipos sem dados suficientes não aparecem
- [ ] Testes de cada tipo, incluindo dados insuficientes e valores abaixo dos limites mínimos
- [ ] Mesmo resultado que a função do frontend (FE26) para os mesmos dados
