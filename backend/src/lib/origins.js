/**
 * Origens que podem chamar a API pelo navegador (CORS), a partir do FRONTEND_URL.
 *
 * - Produção: só o endereço do frontend, ex.: `https://finova.vercel.app`.
 * - Prévias da Vercel: um endereço com `*`, ex.: `https://finova-frontend-*-conta.vercel.app`.
 *   O `*` vale um trecho do endereço só com letras minúsculas, números e hífen, sem pontos,
 *   para não aceitar outro domínio.
 * Vários endereços vão separados por vírgula.
 * @param {string} value
 * @returns {(origin: string | undefined) => boolean}
 */
export function originMatcher(value) {
  const patterns = value
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter(Boolean)
    .map((entry) => {
      const escaped = entry.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '[a-z0-9-]+')
      return new RegExp(`^${escaped}$`)
    })
  return (origin) => Boolean(origin) && patterns.some((pattern) => pattern.test(origin))
}
