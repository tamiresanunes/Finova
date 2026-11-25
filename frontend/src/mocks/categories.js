/**
 * Categorias padrão, iguais para todos os usuários (o seed do backend usa a mesma lista).
 * "Metas/Reserva" é do sistema: só aportes e resgates de metas a usam, por isso não tem tipo.
 */
export const DEFAULT_CATEGORIES = [
  { id: 'cat-salario', name: 'Salário', type: 'ENTRADA', color: '#059669' },
  { id: 'cat-freelance', name: 'Freelance', type: 'ENTRADA', color: '#0284c7' },
  { id: 'cat-vendas', name: 'Vendas', type: 'ENTRADA', color: '#d97706' },
  { id: 'cat-outras-receitas', name: 'Outras receitas', type: 'ENTRADA', color: '#71717a' },
  { id: 'cat-moradia', name: 'Moradia', type: 'SAIDA', color: '#4f46e5' },
  { id: 'cat-alimentacao', name: 'Alimentação', type: 'SAIDA', color: '#f59e0b' },
  { id: 'cat-transporte', name: 'Transporte', type: 'SAIDA', color: '#0ea5e9' },
  { id: 'cat-saude', name: 'Saúde', type: 'SAIDA', color: '#10b981' },
  { id: 'cat-educacao', name: 'Educação', type: 'SAIDA', color: '#8b5cf6' },
  { id: 'cat-lazer', name: 'Lazer', type: 'SAIDA', color: '#ec4899' },
  { id: 'cat-assinaturas', name: 'Assinaturas', type: 'SAIDA', color: '#14b8a6' },
  { id: 'cat-impostos', name: 'Impostos', type: 'SAIDA', color: '#64748b' },
  { id: 'cat-outras-despesas', name: 'Outras despesas', type: 'SAIDA', color: '#a1a1aa' },
].map((category) => ({ ...category, isDefault: true, isSystem: false }))

export const GOALS_CATEGORY_ID = 'cat-metas-reserva'

export const SYSTEM_CATEGORIES = [
  {
    id: GOALS_CATEGORY_ID,
    name: 'Metas/Reserva',
    type: null,
    color: '#818cf8',
    isDefault: true,
    isSystem: true,
  },
]
