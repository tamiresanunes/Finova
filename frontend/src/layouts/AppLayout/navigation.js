import { PATHS } from '../../routes/paths.js'

// Itens do menu lateral, agrupados como nas telas: "Menu" e "Conta".
export const NAVIGATION = [
  {
    title: 'Menu',
    items: [
      { to: PATHS.dashboard, label: 'Dashboard', icon: 'dashboard' },
      { to: PATHS.transacoes, label: 'Transações', icon: 'transactions' },
      { to: PATHS.metas, label: 'Metas', icon: 'target' },
      { to: PATHS.orcamento, label: 'Orçamento', icon: 'budget' },
      { to: PATHS.contas, label: 'Contas', icon: 'bills' },
      { to: PATHS.relatorios, label: 'Relatórios', icon: 'reports' },
    ],
  },
  {
    title: 'Conta',
    items: [
      { to: PATHS.configuracoes, label: 'Configurações', icon: 'settings' },
      { to: PATHS.perfil, label: 'Perfil', icon: 'user' },
    ],
  },
]
