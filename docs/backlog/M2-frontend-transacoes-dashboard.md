# M2 – Frontend: Transações e Dashboard

Objetivo: o usuário consegue cadastrar, editar, excluir, listar e encontrar transações, e vê o resumo delas no dashboard. Tudo com dados simulados.

---

## FE08 · Formulário de criar e editar transação

- **Milestone:** M2 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `transações` `mock` `prioridade: alta`
- **Requisitos:** RF08, RF09
- **Depende de:** FE03, FE05, FE06

**Descrição**
Criar o formulário em modal para cadastrar e editar receitas e despesas. Ele abre pela tela de Transações e por um botão "Nova transação" sempre visível no cabeçalho.

**Regras de negócio**
- RN08.1: toda transação tem data, descrição, categoria, valor e tipo.
- RN08.2: o valor é maior que zero.
- RN08.3: o tipo é Entrada ou Saída.
- RN09.1: depois de editar, todos os cálculos se atualizam automaticamente.
- RN28.4: editar uma transação de aporte em meta atualiza o aporte também.

**Critérios de aceite**
- [ ] Campos: tipo (Entrada/Saída), valor (`MoneyInput`), data (hoje por padrão), descrição e categoria
- [ ] A lista de categorias mostra só as do tipo escolhido
- [ ] Não salva com campo obrigatório vazio nem com valor ≤ 0; o erro aparece abaixo do campo
- [ ] Na edição, o formulário já vem preenchido
- [ ] Depois de salvar: o modal fecha, aparece uma mensagem de sucesso e a lista e o dashboard mudam sem recarregar
- [ ] Editar uma transação de aporte atualiza o valor acumulado da meta
- [ ] Funciona só com teclado (Tab, Enter para salvar, Esc para fechar)

---

## FE09 · Excluir transação

- **Milestone:** M2 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `transações` `mock` `novo-requisito` `prioridade: alta`
- **Requisitos:** RF22
- **Depende de:** FE08, FE10

**Descrição**
Permitir excluir uma transação pela tabela e pelo modal de edição, sempre com confirmação.

**Regras de negócio**
- RN22.1: o sistema pede confirmação antes de excluir.
- RN22.2: depois de excluir, todos os cálculos são refeitos.
- RN22.3: se a transação era um aporte em meta, o aporte também é removido.
- RN22.4: se a transação veio do pagamento de uma conta, a conta volta para Pendente.

**Critérios de aceite**
- [ ] Botão "Excluir" em cada linha da tabela e no modal de edição
- [ ] A confirmação mostra descrição, data e valor da transação
- [ ] Se a transação é um aporte ou o pagamento de uma conta, a confirmação avisa o que acontecerá com a meta ou a conta
- [ ] Depois de confirmar: mensagem de sucesso e saldo, dashboard, metas, orçamento e contas atualizados
- [ ] Cancelar não altera nada

---

## FE10 · Tabela de transações

- **Milestone:** M2 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `transações` `mock` `prioridade: alta`
- **Requisitos:** RF10
- **Depende de:** FE03, FE05

**Descrição**
Criar a página `/transacoes`, com todas as transações do usuário numa tabela.

**Regras de negócio**
- RN10.1: a tabela mostra data, descrição, categoria, valor e tipo.
- RN10.2: a ordem padrão é por data, da mais recente para a mais antiga.

**Critérios de aceite**
- [ ] Colunas: data, descrição, categoria, tipo, valor e ações (editar e excluir)
- [ ] Entradas em verde com sinal `+`; saídas na cor de despesa com sinal `−`
- [ ] Ordem inicial por data decrescente
- [ ] Paginação de 20 itens por página, com o total de registros
- [ ] Botão "Nova transação" no topo da página
- [ ] Mensagem e botão para cadastrar quando não há transações
- [ ] Skeleton enquanto carrega

---

## FE11 · Filtros, busca e ordenação de transações

- **Milestone:** M2 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `transações` `mock` `prioridade: média`
- **Requisitos:** RF11, RF12, RF13
- **Depende de:** FE10

**Descrição**
Adicionar à tabela de transações filtros, busca por descrição e ordenação pelas colunas.

**Regras de negócio**
- RN11.1 a RN11.3: filtros por período, categoria e faixa de valores.
- RN12.1: a busca atualiza os resultados enquanto o usuário digita.
- RN13.1 a RN13.3: ordenação por data, valor e categoria.

**Critérios de aceite**
- [ ] Filtro de período com atalhos (Este mês, Mês passado, Últimos 3 meses, Este ano) e datas personalizadas
- [ ] Filtro por uma ou mais categorias
- [ ] Filtro por valor mínimo e máximo; mostra erro se o mínimo for maior que o máximo
- [ ] Busca por descrição sem diferenciar maiúsculas e acentos, com espera de 300 ms após a digitação
- [ ] Clicar no cabeçalho de Data, Valor ou Categoria ordena; clicar de novo inverte a ordem; uma seta mostra a ordem atual
- [ ] Filtros, busca e ordenação funcionam juntos
- [ ] Botão "Limpar filtros"
- [ ] Os filtros ficam na URL (`?de=...&ate=...`), então continuam ao recarregar e podem ser compartilhados
- [ ] Mensagem própria quando nenhum resultado bate com os filtros

---

## FE12 · Dashboard: cards de saldo, receitas e despesas

- **Milestone:** M2 · **Prioridade:** 🔴 Alta
- **Labels:** `frontend` `dashboard` `mock` `prioridade: alta`
- **Requisitos:** RF01, RF02
- **Depende de:** FE03, FE05, FE06

**Descrição**
Criar o topo do Dashboard (`/`): o saldo atual em destaque e os totais de receitas e despesas do mês, com seletor de mês.

**Regras de negócio**
- RN01.1: mostra o saldo atual consolidado (todas as transações, não só as do mês).
- RN01.2: saldo = receitas − despesas.
- RN01.3: os valores se atualizam após qualquer alteração nas transações.
- RN02.1: receitas e despesas consideram só o mês selecionado.
- RN02.2: receitas e despesas aparecem separadas.

**Critérios de aceite**
- [ ] Título da página "Visão geral" (Newsreader 32 px)
- [ ] Card de saldo atual em Newsreader 40 px; valor negativo aparece na cor de alerta
- [ ] Cards de receitas e despesas do mês em Plus Jakarta Sans 20 px Bold
- [ ] Seletor de mês com setas (anterior/próximo) e nome do mês; começa no mês atual
- [ ] Trocar o mês atualiza receitas e despesas, mas não o saldo atual
- [ ] Criar, editar ou excluir uma transação atualiza os cards sem recarregar a página
- [ ] Skeleton enquanto carrega

---

## FE13 · Dashboard: gráfico de evolução financeira

- **Milestone:** M2 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `dashboard` `mock` `prioridade: média`
- **Requisitos:** RF03
- **Depende de:** FE06, FE12

**Descrição**
Gráfico com a evolução do saldo ao longo do tempo, feito com Recharts.

**Regras de negócio**
- RN03.1: o gráfico usa os dados das transações cadastradas.
- RN03.2: o usuário pode mudar o período exibido.

**Critérios de aceite**
- [ ] Recharts instalado
- [ ] Gráfico de área ou linha com o saldo acumulado ao fim de cada mês
- [ ] Opções de período: 3 meses, 6 meses (padrão), 12 meses e personalizado
- [ ] Ao passar o mouse, aparece o mês, o saldo, as receitas e as despesas em BRL
- [ ] Cores da paleta (linha em vinho, área em rosé com transparência)
- [ ] Mensagem própria quando não há dados no período
- [ ] O gráfico se ajusta à largura da tela

---

## FE14 · Dashboard: gráfico de gastos por categoria

- **Milestone:** M2 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `dashboard` `mock` `prioridade: média`
- **Requisitos:** RF04
- **Depende de:** FE06, FE12

**Descrição**
Gráfico de rosca com a divisão das despesas do mês selecionado por categoria.

**Regras de negócio**
- RN04.1: só contam as despesas.
- RN04.2: o valor de cada categoria é a soma das despesas dela.
- RN04.3: a categoria "Metas/Reserva" não entra.

**Critérios de aceite**
- [ ] Gráfico de rosca do Recharts, com o total de despesas no centro
- [ ] Legenda com nome, valor em BRL e % de cada categoria, da maior para a menor
- [ ] Com mais de 6 categorias, as menores se juntam em "Outras"
- [ ] Usa o mês escolhido no seletor do FE12
- [ ] Mensagem própria quando não há despesas no mês
- [ ] Teste confirma que receitas e "Metas/Reserva" ficam de fora

---

## FE15 · Dashboard: últimas transações e progresso das metas

- **Milestone:** M2 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `dashboard` `metas` `mock` `prioridade: média`
- **Requisitos:** RF05, RF06
- **Depende de:** FE06, FE12

**Descrição**
Dois blocos no Dashboard: as últimas transações e o andamento das metas ativas.

**Regras de negócio**
- RN05.1: as transações aparecem da mais recente para a mais antiga.
- RN05.2: aparece uma quantidade limitada de registros.
- RN06.1: o progresso é o valor acumulado em relação ao valor da meta.
- RN06.2: só aparecem metas ativas (não concluídas).

**Critérios de aceite**
- [ ] Bloco "Últimas transações" com as 5 mais recentes (data, descrição, categoria e valor) e link "Ver todas" para `/transacoes`
- [ ] Bloco "Metas" com até 3 metas ativas: nome, barra de progresso, %, valor acumulado / valor alvo e badge de status
- [ ] Link "Ver todas" para `/metas`
- [ ] Mensagem com convite para criar uma meta quando não há metas ativas
- [ ] Os dois blocos se atualizam depois de mudanças em transações ou aportes
