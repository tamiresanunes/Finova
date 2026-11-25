import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth/useAuth.js'
import { PATHS } from './paths.js'

/** Só deixa passar usuários logados (RN30.2). Os demais vão para o login. */
export default function PrivateRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    // Guarda a página pedida para voltar a ela depois do login
    return <Navigate to={PATHS.login} replace state={{ from: location }} />
  }

  return <Outlet />
}
