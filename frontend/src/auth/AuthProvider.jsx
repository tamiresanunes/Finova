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

  // Depois de editar o perfil: o nome novo aparece na hora (ex.: "Olá, ..." no Dashboard)
  const updateUser = useCallback((user) => {
    setSession((current) => {
      const next = { ...current, user }
      writeSession(next)
      return next
    })
  }, [])

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session),
      signIn,
      signOut,
      updateUser,
    }),
    [session, signIn, signOut, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
