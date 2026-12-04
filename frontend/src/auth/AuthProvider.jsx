import { useCallback, useEffect, useMemo, useState } from 'react'
import { setSessionExpiredHandler } from '../services/http.js'
import { AuthContext } from './AuthContext.js'
import { readSession, writeSession } from './session.js'

/**
 * Guarda a sessão do usuário e a mantém ao recarregar a página.
 * Quem cria a sessão é a tela de login (FE07 com mock, INT02 com a API).
 */
export default function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession)
  // A API recusou o token (expirado ou inválido): o login avisa por que a pessoa saiu
  const [sessionExpired, setSessionExpired] = useState(false)

  const signIn = useCallback((newSession) => {
    writeSession(newSession)
    setSession(newSession)
    setSessionExpired(false)
  }, [])

  const signOut = useCallback(() => {
    writeSession(null)
    setSession(null)
  }, [])

  // RN30.3: qualquer 401 numa rota com login encerra a sessão; o PrivateRoute leva ao login
  useEffect(
    () =>
      setSessionExpiredHandler(() => {
        if (!readSession()) return
        signOut()
        setSessionExpired(true)
      }),
    [signOut],
  )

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
      sessionExpired,
      signIn,
      signOut,
      updateUser,
    }),
    [session, sessionExpired, signIn, signOut, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
