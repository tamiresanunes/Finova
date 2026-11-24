# M4 – Frontend: Relatórios e Acabamento

Objetivo: relatórios, comparação, exportação e insights, mais a gestão de categorias e o acabamento da interface (estados, responsividade e acessibilidade). Ao fim deste milestone, o frontend está completo com dados simulados.

---

## FE23 · Relatório por categoria com filtro de período

- **Milestone:** M4 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `relatórios` `mock` `prioridade: média`
- **Requisitos:** RF17, RF19
- **Depende de:** FE03, FE05, FE06

**Descrição**
Criar a página `/relatorios`, com receitas e despesas agrupadas por categoria no período escolhido.

**Regras de negócio**
- RN17.1: os dados consideram só o período selecionado.
- RN19.1: o usuário pode escolher um intervalo de datas personalizado.

**Critérios de aceite**
- [ ] Filtro de período com atalhos (Este mês, Mês passado, Últimos 3 meses, Últimos 6 meses, Este ano) e datas personalizadas
- [ ] A data inicial não pode ser depois da final
- [ ] Cards de resumo do período: receitas, despesas e resultado (receitas − despesas)
- [ ] Tabela de despesas por categoria: categoria, total, % do total e número de transações, da maior para a menor
- [ ] Tabela igual para as receitas
- [ ] Gráfico de barras horizontais (Recharts) com as despesas por categoria
- [ ] O período escolhido fica na URL
- [ ] Mensagem própria quando o período não tem transações

---

## FE24 · Comparação entre meses

- **Milestone:** M4 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `relatórios` `mock` `prioridade: média`
- **Requisitos:** RF18
- **Depende de:** FE23

**Descrição**
Aba "Comparar" na página de relatórios, para comparar os mesmos indicadores em meses diferentes.

**Regras de negócio**
- RN18.1: a comparação usa os mesmos indicadores para todos os períodos.

**Critérios de aceite**
- [ ] O usuário escolhe de 2 a 6 meses (o padrão é o mês atual e o anterior)
- [ ] Indicadores de cada mês: receitas, despesas, resultado, taxa de poupança e as 5 maiores categorias de despesa
- [ ] Tabela comparativa com a variação absoluta (R$) e percentual em relação ao mês anterior da seleção, com seta para cima ou para baixo
- [ ] A cor da variação considera o sentido: despesa que sobe é ruim; receita que sobe é boa
- [ ] Gráfico de barras agrupadas (Recharts) com receitas e despesas por mês
- [ ] Mês sem dados aparece com zeros, sem quebrar a tela

---

## FE25 · Exportar relatórios em PDF e CSV

- **Milestone:** M4 · **Prioridade:** 🟢 Baixa
- **Labels:** `frontend` `relatórios` `prioridade: baixa`
- **Requisitos:** RF20
- **Depende de:** FE23, FE24

**Descrição**
Botões para exportar o relatório que está na tela em PDF ou CSV. Os arquivos são gerados no navegador.

**Regras de negócio**
- RN20.1: exportação nos formatos PDF e CSV.
- RN20.2: os dados exportados respeitam os filtros aplicados.

**Critérios de aceite**
- [ ] Botão "Exportar" com as opções PDF e CSV, na página de relatórios
- [ ] CSV em UTF-8 com BOM e separador `;`, para abrir certo no Excel em português; colunas: data, descrição, categoria, tipo e valor (com vírgula decimal)
- [ ] PDF com `jsPDF` + `jspdf-autotable`: cabeçalho "Finova", período e filtros aplicados, cards de resumo, tabela por categoria e lista das transações
- [ ] O PDF usa as cores da marca no cabeçalho e nas tabelas
- [ ] Nome do arquivo: `finova-relatorio_AAAA-MM-DD_AAAA-MM-DD.pdf` (ou `.csv`)
- [ ] Na aba "Comparar", a exportação traz a tabela comparativa
- [ ] O conteúdo exportado é o mesmo que aparece na tela

---

## FE26 · Insights financeiros

- **Milestone:** M4 · **Prioridade:** 🟢 Baixa
- **Labels:** `frontend` `insights` `mock` `prioridade: baixa`
- **Requisitos:** RF21
- **Depende de:** FE06, FE16

**Descrição**
Escrever a função que gera os insights e mostrá-los nos relatórios e num bloco resumido no Dashboard.

**Regras de negócio**
- RN21.1: os insights são gerados automaticamente a partir das transações.
- RN21.2: só aparecem insights que os dados do usuário permitem calcular.
- RN21.3: os insights apenas informam e nunca alteram dados.
- RN21.4: tipos de insight:

| Insight | Exemplo | Dados mínimos |
|---|---|---|
| Variação por categoria | "Você gastou 35% a mais em Alimentação que sua média" | 2 meses de histórico |
| Maior gasto | "Moradia representa 42% das suas despesas" | 5 despesas no mês |
| Taxa de poupança | "Você guardou 18% da sua renda este mês (12% no mês anterior)" | Receita no mês |
| Projeção do mês | "No ritmo atual, você gastará R$ 3.200 até o fim do mês" | 7 dias do mês já passados |
| Ritmo da meta | "Para cumprir a meta no prazo, guarde R$ 450 por mês" | Meta ativa com prazo |
| Gastos que se repetem | "Netflix aparece todo mês: R$ 55" | Mesma descrição em 3 meses |
| Reforço positivo | "Você reduziu Transporte em 20%" | 2 meses de histórico |

- RN21.5: uma variação só vira insight se for de pelo menos 15% **e** de pelo menos R$ 50.
- RN21.6: aparecem no máximo 5 insights, os mais relevantes primeiro.

**Critérios de aceite**
- [ ] Função `generateInsights(dados, hoje)` em `src/utils/finance/insights.js`, com os 7 tipos
- [ ] Cada tipo só é gerado quando os dados mínimos existem
- [ ] Relevância medida pelo impacto em reais; no máximo 5 insights
- [ ] A função não altera nenhum dado (teste confirma que os dados de entrada continuam iguais)
- [ ] Testes para cada tipo, incluindo os casos sem dados suficientes e abaixo dos limites mínimos
- [ ] Bloco "Insights" na página de relatórios, com ícone por tipo
- [ ] Bloco no Dashboard com os 2 insights mais relevantes e link para os relatórios
- [ ] Mensagem própria quando ainda não há dados suficientes ("Cadastre mais transações para receber insights")

---

## FE27 · Gerenciar categorias

- **Milestone:** M4 · **Prioridade:** 🟢 Baixa
- **Labels:** `frontend` `categorias` `mock` `prioridade: baixa`
- **Requisitos:** apoio ao RF08 (toda transação exige categoria)
- **Depende de:** FE03, FE05

**Descrição**
Criar a página `/configuracoes/categorias`, onde o usuário vê as categorias padrão e cria as suas.

**Regras de negócio**
- Categorias padrão e "Metas/Reserva" não podem ser editadas nem excluídas.
- Uma categoria em uso por transações, contas ou orçamento não pode ser excluída.
- Não pode haver duas categorias com o mesmo nome e tipo.

**Critérios de aceite**
- [ ] Lista separada em Receitas e Despesas, com a cor de cada categoria
- [ ] Criar uma categoria com nome, tipo e cor (escolhida entre cores da paleta)
- [ ] Editar e excluir categorias criadas pelo usuário
- [ ] Tentar excluir uma categoria em uso mostra quantos itens usam ela
- [ ] Categorias novas aparecem na hora nos formulários e filtros

---

## FE28 · Estados de carregamento, vazio e erro

- **Milestone:** M4 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `design-system` `prioridade: média`
- **Requisitos:** —
- **Depende de:** FE08 a FE27

**Descrição**
Revisar todas as telas para que mostrem o que está acontecendo enquanto carregam, quando estão vazias e quando dão erro.

**Regras de negócio**
- O usuário sempre recebe uma resposta visível depois de qualquer ação.

**Critérios de aceite**
- [ ] Toda página e bloco do Dashboard mostra skeleton enquanto carrega
- [ ] Toda lista tem mensagem de vazio com um botão de ação
- [ ] Toda falha de carregamento mostra a mensagem de erro e o botão "Tentar novamente"
- [ ] Toda ação (salvar, excluir, pagar, aportar) mostra uma mensagem de sucesso ou de erro
- [ ] Os botões de enviar ficam desabilitados durante a requisição, para não enviar duas vezes
- [ ] Testado com a simulação de erro do FE05 ligada

---

## FE29 · Responsividade e acessibilidade

- **Milestone:** M4 · **Prioridade:** 🟡 Média
- **Labels:** `frontend` `design-system` `prioridade: média`
- **Requisitos:** —
- **Depende de:** FE08 a FE27

**Descrição**
Fazer todas as telas funcionarem bem no celular, tablet e computador, e serem usáveis com teclado e leitor de tela.

**Regras de negócio**
- O sistema é usável a partir de 360 px de largura, sem rolagem horizontal da página.

**Critérios de aceite**
- [ ] Testado nas larguras 360, 768, 1024 e 1440 px
- [ ] Abaixo de 1024 px, o menu lateral vira um menu que abre por um botão
- [ ] Abaixo de 768 px, as tabelas viram listas de cards
- [ ] Gráficos se ajustam à largura e continuam legíveis
- [ ] Modais ocupam a tela inteira no celular
- [ ] Todas as ações funcionam só com teclado, com foco visível
- [ ] Todos os campos têm label; botões só com ícone têm `aria-label`
- [ ] Modais com `role="dialog"` e foco preso dentro deles
- [ ] Lighthouse de acessibilidade ≥ 90 no Dashboard e em Transações
