import { createContext } from 'react'

/** Contexto das mensagens rápidas. Use o hook `useToast()` em vez de ler direto. */
export const ToastContext = createContext(null)
