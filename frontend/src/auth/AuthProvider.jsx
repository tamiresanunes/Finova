import { useCallback, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext.js'
import { readSession, writeSession } from './session.js'

/**
 * Guarda a sessão do usuário e a mantém ao recarregar a página.
 * Quem cria a sessão é a tela de login (FE07 com mock, INT02 com a API).
 */
export default function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession)

  const signIn = useCallback((newSession) => {
    writeSession(newSession)
    setSession(newSession)
  }, [])

  const signOut = useCallback(() => {
    writeSession(null)
    setSession(null)
  }, [])

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session),
      signIn,
      signOut,
    }),
    [session, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
