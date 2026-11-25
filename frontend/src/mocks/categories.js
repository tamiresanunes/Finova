/**
 * Categorias padrão, iguais para todos os usuários (o seed do backend usa a mesma lista).
 * "Metas/Reserva" é do sistema: só aportes e resgates de metas a usam, por isso não tem tipo.
 */
export const DEFAULT_CATEGORIES = [
  { id: 'cat-salario', name: 'Salário', type: 'ENTRADA', color: '#2e6b4e' },
  { id: 'cat-freelance', name: 'Freelance', type: 'ENTRADA', color: '#3a5a7c' },
  { id: 'cat-vendas', name: 'Vendas', type: 'ENTRADA', color: '#8a5a00' },
  { id: 'cat-outras-receitas', name: 'Outras receitas', type: 'ENTRADA', color: '#756c69' },
  { id: 'cat-moradia', name: 'Moradia', type: 'SAIDA', color: '#7d2a42' },
  { id: 'cat-alimentacao', name: 'Alimentação', type: 'SAIDA', color: '#b8797b' },
  { id: 'cat-transporte', name: 'Transporte', type: 'SAIDA', color: '#3a5a7c' },
  { id: 'cat-saude', name: 'Saúde', type: 'SAIDA', color: '#2e6b4e' },
  { id: 'cat-educacao', name: 'Educação', type: 'SAIDA', color: '#8a5a00' },
  { id: 'cat-lazer', name: 'Lazer', type: 'SAIDA', color: '#a35d7a' },
  { id: 'cat-assinaturas', name: 'Assinaturas', type: 'SAIDA', color: '#5b4b8a' },
  { id: 'cat-impostos', name: 'Impostos', type: 'SAIDA', color: '#4f1a2b' },
  { id: 'cat-outras-despesas', name: 'Outras despesas', type: 'SAIDA', color: '#8f847f' },
].map((category) => ({ ...category, isDefault: true, isSystem: false }))

export const GOALS_CATEGORY_ID = 'cat-metas-reserva'

export const SYSTEM_CATEGORIES = [
  {
    id: GOALS_CATEGORY_ID,
    name: 'Metas/Reserva',
    type: null,
    color: '#b8797b',
    isDefault: true,
    isSystem: true,
  },
]
