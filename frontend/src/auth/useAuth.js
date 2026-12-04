import { useContext } from 'react'
import { AuthContext } from './AuthContext.js'

/**
 * Sessão do usuário logado.
 *
 * @returns {{
 *   user: { id: string, name: string, email: string } | null,
 *   token: string | null,
 *   isAuthenticated: boolean,
 *   sessionExpired: boolean,
 *   signIn: (session: { user: object, token: string }) => void,
 *   signOut: () => void,
 * }}
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth precisa estar dentro de <AuthProvider>.')
  return context
}
