# Roteiro de teste do Finova (QA01)

Teste manual de todos os requisitos (RF01 a RF30) no ambiente publicado. O MVP só é considerado entregue com os 30 requisitos aprovados.

## Ambiente

- **App:** https://finova-frontend-six.vercel.app
- **API:** https://finova-api-peach.vercel.app/api (o `GET /api/health` responde `{"status":"ok"}`)
- **Onde rodar:** no computador (Chrome, Firefox e Safari ou Edge) e no celular (navegador padrão do aparelho).
- **Conta:** crie uma conta nova só para o teste, com dados fictícios (ex.: "Ana Teste", `ana.teste+qa@exemplo.com`). Ela começa vazia, o que deixa os resultados previsíveis. No fim, apague os dados criados ou guarde a conta só para testes.
- **Data do teste:** anote o dia em que rodou, porque status de metas, contas e alertas dependem da data.

## Como registrar uma falha

1. Abra uma issue com a label `bug` e uma label de prioridade (`prioridade: alta`, `prioridade: média` ou `prioridade: baixa`).
2. No título, use o código do caso (ex.: `CT-RF08-2: valor zero é aceito no cadastro de transação`).
3. No corpo, informe: navegador e aparelho, passos, o que era esperado, o que aconteceu, e um print se ajudar.
4. Marque o caso como ❌ na tabela de resultados, com o número da issue.

Prioridade alta: o requisito não funciona ou dados ficam errados. Média: funciona com contorno ou o problema é visual mas atrapalha o uso. Baixa: detalhe visual ou de texto.

## Casos de teste

Rode os casos na ordem: os primeiros criam os dados que os seguintes usam.

### Conta e acesso

| Caso      | Passos                                                                            | Resultado esperado                                                               |
| --------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| CT-RF29-1 | Em "Criar conta", preencha nome, e-mail e uma senha de 8 caracteres ou mais.      | A conta é criada e o app abre a "Dashboard" já logado, sem dados.                |
| CT-RF29-2 | Tente criar outra conta com o mesmo e-mail.                                       | Aparece "Este e-mail já está cadastrado." no campo; nenhuma conta nova é criada. |
| CT-RF29-3 | Tente criar uma conta com senha de 7 caracteres e com algum campo vazio.          | O formulário mostra o erro em cada campo e não envia.                            |
| CT-RF30-1 | Clique em "Sair" no menu lateral e entre de novo com o e-mail e a senha corretos. | Volta para a "Dashboard" com os mesmos dados.                                    |
| CT-RF30-2 | Tente entrar com a senha errada.                                                  | Aparece "E-mail ou senha incorretos.", sem dizer qual dos dois está errado.      |
| CT-RF30-3 | Depois de sair, abra direto um endereço interno (ex.: `/transacoes`).             | O app manda para o login; depois de entrar, abre a página pedida.                |

### Transações

| Caso      | Passos                                                                                                                               | Resultado esperado                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| CT-RF08-1 | Em "Transações", crie uma Receita (ex.: Salário, R$ 5.000,00, dia 1 do mês) e quatro Despesas de categorias diferentes no mês atual. | Cada transação aparece na tabela com uma mensagem de sucesso.                            |
| CT-RF08-2 | Tente salvar uma transação com valor 0, sem descrição ou sem categoria.                                                              | O formulário mostra o erro em cada campo e não salva.                                    |
| CT-RF08-3 | Crie uma Despesa no mês passado e outra há dois meses (ex.: Alimentação).                                                            | As duas aparecem na tabela quando o período inclui esses meses.                          |
| CT-RF09-1 | Edite uma Despesa: troque o valor e a categoria.                                                                                     | A tabela mostra os novos valores; o saldo e os totais da "Dashboard" mudam junto.        |
| CT-RF22-1 | Exclua uma transação e cancele na confirmação; depois exclua e confirme.                                                             | Cancelar não apaga nada. Confirmar remove a transação e refaz saldo e totais.            |
| CT-RF10-1 | Veja a tabela de transações.                                                                                                         | Colunas de data, descrição, categoria, valor e tipo; da mais recente para a mais antiga. |
| CT-RF11-1 | Filtre por período, depois por uma categoria, depois por uma faixa de valores; depois limpe os filtros.                              | Só ficam as transações que atendem a todos os filtros; limpar volta à lista completa.    |
| CT-RF12-1 | Digite parte da descrição de uma transação na busca.                                                                                 | A lista se atualiza enquanto você digita e mostra só as que contêm o texto.              |
| CT-RF13-1 | Ordene por data, por valor e por categoria, nos dois sentidos.                                                                       | A ordem da tabela muda conforme a coluna e o sentido escolhidos.                         |

### Dashboard

| Caso      | Passos                                                                              | Resultado esperado                                                                                     |
| --------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| CT-RF01-1 | Abra a "Dashboard" e compare o saldo atual com as transações cadastradas.           | Saldo = todas as receitas − todas as despesas (de todos os meses). Saldo negativo aparece em vermelho. |
| CT-RF02-1 | Veja os cards de receitas e despesas e use as setas para ir ao mês passado.         | Os cards mostram só o mês escolhido; o saldo atual não muda ao trocar o mês.                           |
| CT-RF03-1 | Veja o gráfico de evolução e troque o período (3, 6 ou 12 meses, ou personalizado). | O gráfico mostra receitas e despesas por mês conforme as transações e muda com o período.              |
| CT-RF04-1 | Veja o gráfico de gastos por categoria.                                             | Só entram despesas do mês, somadas por categoria; "Metas/Reserva" não aparece.                         |
| CT-RF05-1 | Veja a lista de últimas transações.                                                 | Poucas transações, da mais recente para a mais antiga; o link leva à página de transações.             |
| CT-RF06-1 | Depois de criar metas (próxima seção), volte à "Dashboard".                         | Aparecem só as metas ativas, com a barra de progresso; meta concluída não aparece.                     |

### Metas

| Caso      | Passos                                                                                                                                                              | Resultado esperado                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| CT-RF14-1 | Em "Metas", crie uma meta com nome, valor alvo (ex.: R$ 1.000,00) e prazo daqui a 6 meses.                                                                          | A meta aparece com 0% e status "Em dia".                                                  |
| CT-RF14-2 | Tente criar uma meta com valor alvo 0 ou sem prazo.                                                                                                                 | O formulário mostra o erro e não salva.                                                   |
| CT-RF28-1 | Faça um aporte manual de R$ 200,00 na meta.                                                                                                                         | O acumulado vai para R$ 200,00; o saldo atual não muda.                                   |
| CT-RF28-2 | Faça um aporte "do saldo" de R$ 100,00.                                                                                                                             | O acumulado sobe; aparece uma Despesa em "Metas/Reserva" e o saldo atual diminui.         |
| CT-RF28-3 | Faça um resgate de R$ 50,00.                                                                                                                                        | O acumulado diminui e aparece uma Receita em "Metas/Reserva".                             |
| CT-RF28-4 | Exclua, em "Transações", a Despesa criada pelo aporte "do saldo".                                                                                                   | O aporte some da meta e o acumulado é refeito.                                            |
| CT-RF15-1 | Compare o percentual da meta com acumulado ÷ valor alvo.                                                                                                            | O percentual bate e muda sozinho a cada aporte ou resgate.                                |
| CT-RF16-1 | Faça aportes até o alvo em outra meta. Para ver "Atrasada" (o prazo não pode ser no passado), entre com o usuário de demonstração e veja a meta "Viagem de férias". | A meta que chegou ao alvo fica "Concluída"; a "Viagem de férias" aparece como "Atrasada". |

### Orçamento

| Caso      | Passos                                                                                                            | Resultado esperado                                                                                                                                |
| --------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| CT-RF23-1 | Em "Orçamento", defina limites para três categorias de despesa do mês.                                            | Os limites são salvos; cada categoria tem um só campo, e campo vazio ou 0 fica sem limite.                                                        |
| CT-RF23-2 | Vá ao mês seguinte e use "Copiar do mês anterior".                                                                | Os mesmos limites aparecem no mês seguinte.                                                                                                       |
| CT-RF24-1 | No mês atual, ajuste os limites para ficar uma categoria abaixo de 80%, uma entre 80% e 100% e uma acima de 100%. | Cada uma mostra gasto, limite e %, com status Dentro do limite, Próximo do limite e Estourado. O total do orçamento aparece contra o total gasto. |

### Contas a pagar e a receber

| Caso      | Passos                                                                                                                  | Resultado esperado                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| CT-RF25-1 | Em "Contas", crie uma conta a pagar recorrente (ex.: Aluguel, vence em 2 dias), uma a receber e uma a pagar já vencida. | As três aparecem na lista; não dá para salvar com valor 0 ou sem vencimento.                             |
| CT-RF27-1 | Veja a lista e use os filtros de status e tipo.                                                                         | Ordem por vencimento, as mais próximas primeiro; a vencida aparece como "Vencida"; os filtros funcionam. |
| CT-RF26-1 | Marque a conta a pagar recorrente como paga.                                                                            | Ela vira "Paga", aparece uma Despesa nas transações e a conta do mês seguinte é criada.                  |
| CT-RF26-2 | Marque a conta a receber como recebida.                                                                                 | Ela vira "Recebida" e aparece uma Receita nas transações.                                                |
| CT-RF26-3 | Exclua, em "Transações", a Despesa do pagamento do CT-RF26-1.                                                           | A conta volta para "Pendente".                                                                           |

### Alertas

| Caso      | Passos                                                 | Resultado esperado                                                                                                            |
| --------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| CT-RF07-1 | Com os dados dos casos anteriores, abra a "Dashboard". | Aparecem alertas de orçamento estourado e de conta vencida (🔴) antes dos de orçamento perto do limite e conta vencendo (🟡). |
| CT-RF07-2 | Pague a conta vencida e aumente o limite estourado.    | Os alertas correspondentes somem sozinhos.                                                                                    |
| CT-RF07-3 | Dispense um alerta.                                    | O alerta some e não volta ao recarregar a página.                                                                             |

### Relatórios e insights

| Caso      | Passos                                                                             | Resultado esperado                                                                                                                     |
| --------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| CT-RF17-1 | Em "Relatórios", veja o relatório por categoria.                                   | Receitas, despesas e resultado do período, e tabelas por categoria com total, % e quantidade.                                          |
| CT-RF19-1 | Troque o atalho de período e depois use "Personalizado" com um intervalo de datas. | Os números mudam conforme o período; data final antes da inicial ou mais de 24 meses mostram erro.                                     |
| CT-RF18-1 | Abra "Comparar meses", adicione e remova meses (entre 2 e 6).                      | Os mesmos indicadores para cada mês, com a variação, a seta e a cor.                                                                   |
| CT-RF20-1 | Exporte o relatório em CSV e em PDF.                                               | Os dois arquivos baixam e têm só as transações do período filtrado na tela.                                                            |
| CT-RF21-1 | Veja os insights na "Dashboard" e em "Relatórios".                                 | No máximo 5 insights, calculados com os seus dados; nenhum insight muda dados. Com a conta nova, só aparecem os que os dados permitem. |

### Em todas as telas

| Caso     | Passos                                                                 | Resultado esperado                                                      |
| -------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| CT-GER-1 | No celular, passe por todas as páginas e abra os formulários.          | Nada fica cortado nem exige rolagem para os lados; o menu abre e fecha. |
| CT-GER-2 | Recarregue a página em qualquer endereço interno (ex.: `/relatorios`). | A página abre normalmente, sem erro 404.                                |

## Resultados

Marque cada célula com ✅ (passou), ❌ (falhou, com o número da issue) ou — (não rodado).

**Data:** \_\_\_\_ · **Quem testou:** \_\_\_\_

| Requisito                           | Chrome (PC) | Firefox (PC) | Safari ou Edge (PC) | Celular |
| ----------------------------------- | ----------- | ------------ | ------------------- | ------- |
| RF01 – Resumo financeiro            |             |              |                     |         |
| RF02 – Receitas e despesas do mês   |             |              |                     |         |
| RF03 – Evolução financeira          |             |              |                     |         |
| RF04 – Gastos por categoria         |             |              |                     |         |
| RF05 – Últimas transações           |             |              |                     |         |
| RF06 – Progresso das metas          |             |              |                     |         |
| RF07 – Alertas financeiros          |             |              |                     |         |
| RF08 – Cadastrar transações         |             |              |                     |         |
| RF09 – Editar transações            |             |              |                     |         |
| RF10 – Lista de transações          |             |              |                     |         |
| RF11 – Filtrar transações           |             |              |                     |         |
| RF12 – Pesquisar transações         |             |              |                     |         |
| RF13 – Ordenar transações           |             |              |                     |         |
| RF14 – Criar metas                  |             |              |                     |         |
| RF15 – Progresso da meta            |             |              |                     |         |
| RF16 – Status das metas             |             |              |                     |         |
| RF17 – Relatórios por categoria     |             |              |                     |         |
| RF18 – Comparar períodos            |             |              |                     |         |
| RF19 – Filtrar relatórios           |             |              |                     |         |
| RF20 – Exportar relatórios          |             |              |                     |         |
| RF21 – Insights                     |             |              |                     |         |
| RF22 – Excluir transação            |             |              |                     |         |
| RF23 – Definir orçamento            |             |              |                     |         |
| RF24 – Acompanhar orçamento         |             |              |                     |         |
| RF25 – Cadastrar contas             |             |              |                     |         |
| RF26 – Marcar conta como paga       |             |              |                     |         |
| RF27 – Visualizar contas            |             |              |                     |         |
| RF28 – Aportes em metas             |             |              |                     |         |
| RF29 – Cadastrar usuário            |             |              |                     |         |
| RF30 – Entrar e sair                |             |              |                     |         |
| Geral (celular e recarregar página) |             |              |                     |         |

### Issues abertas

Encontradas no ensaio local (app e API locais, banco das prévias), antes da rodada em produção:

| Issue | Caso      | Prioridade | Situação |
| ----- | --------- | ---------- | -------- |
| #120  | CT-RF26-3 | Média      | Aberta   |
| #121  | CT-RF02-1 | Baixa      | Aberta   |
| #122  | CT-GER-1  | Baixa      | Aberta   |
