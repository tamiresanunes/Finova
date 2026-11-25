const SESSION_KEY = 'finova:session'

/** Sessão salva no navegador ({ user, token }) ou null. */
export function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY))
    return session?.user && session?.token ? session : null
  } catch {
    return null
  }
}

export function writeSession(session) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    // Sem acesso ao armazenamento (ex.: navegação privada): a sessão vale só nesta aba
  }
}
