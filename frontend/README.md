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
├── auth/            # Sessão do usuário (AuthProvider, useAuth)
├── components/      # Componentes reutilizáveis (Button, Card, Modal, PageHeader...)
├── layouts/         # Estruturas de página (AppLayout com menu lateral, AuthLayout)
├── pages/           # Uma pasta por tela (Dashboard, Transacoes, Metas...)
├── routes/          # Caminhos das rotas e proteção de acesso
├── styles/          # Tokens de cores e tipografia, reset e estilos globais
├── test/            # Configuração dos testes
└── utils/           # Funções de apoio (formatação de valores e datas)
```

Novas pastas só são criadas quando uma issue precisar delas (ex.: `services/` e `mocks/` na FE05).
