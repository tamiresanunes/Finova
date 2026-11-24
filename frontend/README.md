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
├── components/      # Componentes reutilizáveis (Button, Card, Modal...)
├── layouts/         # Estruturas de página (AppLayout, AuthLayout)
├── mocks/           # Dados simulados usados antes do backend existir
├── pages/           # Uma pasta ou arquivo por tela
├── services/        # Funções que buscam e enviam dados (mock ou API)
├── store/           # Estado global da aplicação
├── styles/          # CSS global, cores e tipografia
├── test/            # Configuração dos testes
└── utils/
    └── finance/     # Regras de cálculo financeiro (saldo, metas, orçamento...)
```
