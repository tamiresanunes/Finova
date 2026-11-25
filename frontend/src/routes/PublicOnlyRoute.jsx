import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth/useAuth.js'
import { PATHS } from './paths.js'

/**
 * Telas de login e cadastro: quem já está logado vai para a página que tentou abrir
 * antes do login (guardada pelo PrivateRoute) ou para o Dashboard.
 */
export default function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) return <Outlet />
  return <Navigate to={location.state?.from?.pathname ?? PATHS.dashboard} replace />
}
