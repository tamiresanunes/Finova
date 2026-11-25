import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../auth/useAuth.js'
import { PATHS } from './paths.js'

/** Telas de login e cadastro: quem já está logado vai direto para o Dashboard. */
export default function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Navigate to={PATHS.dashboard} replace /> : <Outlet />
}
