import { createContext } from 'react'

/** Sessão do usuário. Use o hook `useAuth()` em vez de ler direto. */
export const AuthContext = createContext(null)
