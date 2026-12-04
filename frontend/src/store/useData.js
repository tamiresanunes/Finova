import { useContext } from 'react'
import { DataContext } from './DataContext.js'

/**
 * Dados do usuário compartilhados por todas as telas.
 *
 * @returns {{
 *   status: 'loading' | 'ready' | 'error',
 *   error: Error | null,
 *   categories: import('../services/categoryService.js').Category[],
 *   transactions: import('../services/transactionService.js').Transaction[],
 *   goals: import('../services/goalService.js').Goal[],
 *   bills: import('../services/billService.js').Bill[],
 *   budgets: import('../services/budgetService.js').Budget[],  limites do mês atual
 *   alerts: import('../utils/finance/alerts.js').Alert[],  alertas ativos, sem os dispensados
 *   changes: number,  conta as alterações feitas por `mutate` (os blocos do Dashboard buscam de novo)
 *   reload: () => Promise<void>,
 *   mutate: <T>(operation: () => Promise<T>) => Promise<T>,
 *   resetData: () => Promise<void>,
 * }}
 *   `mutate` roda uma chamada de serviço e recarrega os dados, para todas as telas mudarem juntas.
 */
export function useData() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData precisa estar dentro de <DataProvider>.')
  return context
}
