import { Outlet } from 'react-router'
import Icon from '../../components/Icon/Icon.jsx'
import Logo from '../../components/Logo/Logo.jsx'
import './AuthLayout.css'

const HIGHLIGHTS = [
  { icon: 'trendingUp', text: 'Relatórios claros e automáticos' },
  { icon: 'target', text: 'Metas com progresso visual' },
  { icon: 'shield', text: 'Seus dados protegidos' },
]

/** Telas de login e cadastro: apresentação do Finova à esquerda e o formulário à direita. */
export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <aside className="auth-layout__brand">
        <Logo inverse />

        <div className="auth-layout__pitch">
          <p className="auth-layout__headline">Seu dinheiro, organizado de um jeito simples.</p>
          <p className="auth-layout__lead">
            Acompanhe gastos, defina metas e planeje o mês — tudo em um só lugar.
          </p>
          <ul className="auth-layout__highlights">
            {HIGHLIGHTS.map(({ icon, text }) => (
              <li key={icon}>
                <span className="auth-layout__highlight-icon">
                  <Icon name={icon} size={16} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="auth-layout__footer">© {new Date().getFullYear()} Finova</p>
      </aside>

      <main className="auth-layout__main">
        <div className="auth-layout__mobile-logo">
          <Logo />
        </div>
        <div className="auth-layout__card">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
