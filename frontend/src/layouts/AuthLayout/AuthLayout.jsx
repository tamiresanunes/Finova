import { Outlet } from 'react-router'
import Logo from '../../components/Logo/Logo.jsx'
import './AuthLayout.css'

/** Estrutura das telas de login e cadastro: marca no topo e um card central. */
export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <Logo />
      <main className="auth-layout__card">
        <Outlet />
      </main>
    </div>
  )
}
