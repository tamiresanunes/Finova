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
├── services/        # Acesso aos dados, um serviço por área (mesmo formato da API)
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
