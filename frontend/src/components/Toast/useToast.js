import { useContext } from 'react'
import { ToastContext } from './ToastContext.js'

/**
 * Mostra mensagens rápidas de sucesso, erro, aviso ou informação.
 *
 * @example
 * const toast = useToast()
 * toast.success('Transação salva.')
 * toast.error('Não foi possível salvar.', { title: 'Erro' })
 *
 * @returns {{
 *   show: (toast: { type?: 'success'|'error'|'warning'|'info', message: string, title?: string, duration?: number }) => string,
 *   success: (message: string, options?: object) => string,
 *   error: (message: string, options?: object) => string,
 *   warning: (message: string, options?: object) => string,
 *   info: (message: string, options?: object) => string,
 *   dismiss: (id: string) => void,
 * }}
 */
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast precisa estar dentro de <ToastProvider>.')
  return context
}
