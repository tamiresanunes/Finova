# M3 – Frontend: Metas, Orçamento e Contas

Objetivo: telas de metas (com aportes), orçamento mensal e contas a pagar e a receber, mais os alertas que dependem delas. Tudo com dados simulados.

---

## FE16 · Tela de metas: criar, editar, excluir e acompanhar

- **Milestone:** M3 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `metas` `mock` `prioridade: alta`
- **Requisitos:** RF14, RF15, RF16
- **Depende de:** FE03, FE05, FE06

**Descrição**
Criar a página `/metas`, com as metas em cards e o formulário para criar e editar.

**Regras de negócio**
- RN14.1: toda meta tem nome, valor alvo e prazo.
- RN14.2: o valor alvo é maior que zero.
- RN15.1 e RN15.2: o progresso aparece em percentual e se atualiza sozinho.
- RN16.1 e RN16.2: o status (Em dia, Atrasada ou Concluída) se atualiza conforme prazo e progresso.

**Critérios de aceite**
- [ ] Formulário com nome, valor alvo, prazo e valor inicial opcional (que vira um aporte manual)
- [ ] Ao criar, o prazo não pode estar no passado; o valor alvo deve ser maior que zero
- [ ] Card de cada meta: nome, prazo, barra de progresso, %, valor acumulado / valor alvo, valor que falta e badge de status
- [ ] Abas ou filtro: Ativas (padrão), Concluídas e Todas
- [ ] Editar e excluir uma meta; ao excluir, avisa que as transações dos aportes continuam existindo
- [ ] Status e progresso mudam sozinhos após um aporte ou quando o prazo passa
- [ ] Mensagem com convite para criar a primeira meta quando não há nenhuma

---

## FE17 · Aportes e resgates em metas

- **Milestone:** M3 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `metas` `transações` `mock` `novo-requisito` `prioridade: alta`
- **Requisitos:** RF28
- **Depende de:** FE08, FE16

**Descrição**
Permitir guardar dinheiro numa meta (aporte) ou retirar dinheiro dela (resgate), e mostrar o histórico desses movimentos.

**Regras de negócio**
- RN28.1: o valor acumulado é a soma dos aportes.
- RN28.2: o aporte manual não altera o saldo. O aporte "do saldo" cria uma Saída na categoria "Metas/Reserva".
- RN28.3: o resgate é um aporte negativo e cria uma Entrada no saldo.
- RN28.4: editar ou excluir a transação de um aporte atualiza o aporte.
- RN28.5: a meta fica Concluída quando o valor acumulado chega ao valor alvo.

**Critérios de aceite**
- [ ] Botões "Adicionar aporte" e "Resgatar" em cada meta
- [ ] O formulário de aporte pede valor, data e origem: "Já guardado (manual)" ou "Tirar do saldo"
- [ ] Um aporte "Tirar do saldo" cria a transação "Aporte: <nome da meta>" e o saldo diminui
- [ ] Um resgate cria a transação "Resgate: <nome da meta>" (Entrada) e o saldo aumenta
- [ ] O resgate não pode passar do valor acumulado
- [ ] Histórico de cada meta com data, valor, tipo (aporte ou resgate) e origem
- [ ] Excluir um aporte do histórico também exclui a transação ligada a ele
- [ ] Quando a meta é concluída, aparece uma mensagem de parabéns

---

## FE18 · Orçamento mensal: definir limites

- **Milestone:** M3 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `orçamento` `mock` `novo-requisito` `prioridade: média`
- **Requisitos:** RF23
- **Depende de:** FE03, FE05

**Descrição**
Criar a página `/orcamento`, onde o usuário define quanto pode gastar em cada categoria de despesa no mês.

**Regras de negócio**
- RN23.1: o limite é por categoria e por mês, e é maior que zero.
- RN23.2: cada categoria tem no máximo um limite por mês.
- RN23.3: dá para copiar o orçamento do mês anterior.

**Critérios de aceite**
- [ ] Seletor de mês igual ao do Dashboard
- [ ] Modo de edição com a lista de categorias de despesa e um campo de limite para cada uma
- [ ] Categoria sem limite preenchido fica sem orçamento; limite ≤ 0 mostra erro
- [ ] Botão "Copiar do mês anterior", que pede confirmação se o mês já tem limites
- [ ] Um limite pode ser removido
- [ ] "Metas/Reserva" não aparece na lista

---

## FE19 · Orçamento mensal: acompanhar gastos

- **Milestone:** M3 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `orçamento` `mock` `novo-requisito` `prioridade: média`
- **Requisitos:** RF24
- **Depende de:** FE06, FE18

**Descrição**
Mostrar, para cada categoria com limite, quanto já foi gasto no mês e o status.

**Regras de negócio**
- RN24.1: mostra o valor gasto, o limite e o percentual usado, contando só as despesas da categoria no mês.
- RN24.2: status — Dentro do limite (< 80%), Próximo do limite (80% a 100%) ou Estourado (> 100%).
- RN24.3: mostra também o total do orçamento contra o total gasto.

**Critérios de aceite**
- [ ] Card de resumo: total do orçamento, total gasto, quanto ainda pode gastar e % usado
- [ ] Cada categoria com barra de progresso, gasto / limite, % e badge de status colorido
- [ ] A barra passa de 100% de forma visível quando o limite estoura
- [ ] Lista à parte com "Categorias sem orçamento" que tiveram gastos no mês
- [ ] Os valores se atualizam depois de mudanças nas transações
- [ ] Mensagem com convite para definir o orçamento quando o mês não tem nenhum

---

## FE20 · Contas a pagar e a receber: cadastro

- **Milestone:** M3 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `contas` `mock` `novo-requisito` `prioridade: média`
- **Requisitos:** RF25
- **Depende de:** FE03, FE05

**Descrição**
Criar a página `/contas`, com o formulário para cadastrar, editar e excluir contas.

**Regras de negócio**
- RN25.1: toda conta tem descrição, valor, vencimento, categoria e tipo (A pagar ou A receber).
- RN25.2: o valor é maior que zero.
- RN25.3: a conta pode se repetir todo mês; ao ser paga, a do mês seguinte é criada.

**Critérios de aceite**
- [ ] Formulário com tipo, descrição, valor, vencimento, categoria (filtrada pelo tipo) e opção "Repete todo mês"
- [ ] Mostra erro para campos obrigatórios vazios e valor ≤ 0
- [ ] Editar e excluir uma conta, com confirmação
- [ ] Excluir uma conta já paga não exclui a transação criada no pagamento; a confirmação avisa isso
- [ ] Contas recorrentes têm um ícone que as identifica

---

## FE21 · Contas: lista e marcar como paga ou recebida

- **Milestone:** M3 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `contas` `transações` `mock` `novo-requisito` `prioridade: média`
- **Requisitos:** RF26, RF27
- **Depende de:** FE20, FE08

**Descrição**
Mostrar as contas com o status de cada uma e permitir marcá-las como pagas ou recebidas, o que gera a transação automaticamente.

**Regras de negócio**
- RN26.1: marcar como paga cria uma Saída; marcar como recebida cria uma Entrada.
- RN26.2: status — Pendente, Vencida (passou do vencimento sem pagamento) ou Paga/Recebida.
- RN27.1: filtros por status e tipo.
- RN27.2: ordem pela data de vencimento, as mais próximas primeiro.
- RN22.4: excluir a transação do pagamento faz a conta voltar para Pendente.
- RN25.3: pagar uma conta recorrente cria a do mês seguinte.

**Critérios de aceite**
- [ ] Abas "A pagar" e "A receber"
- [ ] Filtro de status: Todas, Pendentes, Vencidas e Pagas
- [ ] Lista ordenada pelo vencimento, com descrição, categoria, valor, vencimento e badge de status
- [ ] Vencidas em destaque; as que vencem em até 3 dias mostram "vence em X dias"
- [ ] Totais no topo: a pagar pendente, a receber pendente e total vencido
- [ ] Ação "Marcar como paga/recebida" pede data do pagamento (hoje por padrão) e valor (igual ao da conta, mas editável)
- [ ] Depois de confirmar: cria a transação, a conta fica Paga/Recebida, o saldo muda e, se for recorrente, a conta do próximo mês aparece
- [ ] Excluir a transação do pagamento faz a conta voltar para Pendente

---

## FE22 · Alertas financeiros

- **Milestone:** M3 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `alertas` `dashboard` `mock` `prioridade: média`
- **Requisitos:** RF07
- **Depende de:** FE06, FE12, FE16, FE19, FE21

**Descrição**
Escrever a função que gera os alertas a partir dos dados e mostrá-los no Dashboard e num ícone de sino no cabeçalho.

**Regras de negócio**
- RN07.1: os alertas são gerados automaticamente a partir das movimentações.
- RN07.2: vários alertas podem aparecer ao mesmo tempo.
- RN07.3: cada alerta é 🔴 Crítico ou 🟡 Atenção; os críticos aparecem primeiro.
- RN07.4: regras dos alertas:

| Alerta | Condição | Nível |
|---|---|---|
| Orçamento estourado | Gasto da categoria > 100% do limite do mês | 🔴 |
| Orçamento perto do limite | Gasto entre 80% e 100% do limite | 🟡 |
| Conta vencida | Conta pendente com vencimento já passado | 🔴 |
| Conta vencendo | Conta pendente que vence em até 3 dias | 🟡 |
| Saldo vai ficar negativo | Saldo atual − contas a pagar pendentes do mês < 0 | 🔴 |
| Mês no vermelho | Despesas do mês > receitas do mês | 🟡 |
| Meta em risco | Meta Atrasada, ou prazo em até 30 dias com progresso abaixo do esperado | 🟡 |
| Gasto fora do padrão | Transação > 2× a média da categoria nos últimos 3 meses | 🟡 |

- RN07.5: o alerta some quando a condição deixa de existir; o usuário também pode dispensá-lo.

**Critérios de aceite**
- [ ] Função `generateAlerts(dados, hoje)` em `src/utils/finance/alerts.js`, com as 8 regras
- [ ] Cada alerta tem uma chave única (regra + item + mês), nível, título, mensagem e link para a tela relacionada
- [ ] Pelo menos um teste unitário por regra, para o caso que dispara e o que não dispara
- [ ] Bloco de alertas no Dashboard: críticos primeiro, depois atenção
- [ ] Sino no cabeçalho mostra quantos alertas ativos existem
- [ ] Botão "Dispensar" em cada alerta; o alerta dispensado não volta naquele mês (salvo no `localStorage`)
- [ ] Os alertas mudam na hora depois de alterações em transações, orçamento, contas ou metas
- [ ] Mensagem positiva quando não há alertas
