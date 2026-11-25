import { NavLink } from 'react-router'
import Icon from '../../components/Icon/Icon.jsx'
import Logo from '../../components/Logo/Logo.jsx'
import { PATHS } from '../../routes/paths.js'
import { NAVIGATION } from './navigation.js'

/**
 * Menu lateral. Recolhido, mostra só os ícones; os nomes continuam acessíveis
 * para leitores de tela e aparecem como dica ao passar o mouse.
 */
export default function Sidebar({ id, collapsed, onNavigate, onSignOut }) {
  return (
    <aside id={id} className="sidebar" aria-label="Menu principal">
      <NavLink to={PATHS.dashboard} className="sidebar__brand" onClick={onNavigate}>
        <Logo showName={!collapsed} />
      </NavLink>

      <nav className="sidebar__nav">
        {NAVIGATION.map((section) => (
          <div key={section.title} className="sidebar__section">
            <p className={collapsed ? 'sr-only' : 'sidebar__section-title'}>{section.title}</p>
            <ul role="list" className="sidebar__list">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === PATHS.dashboard}
                    className="sidebar__link"
                    title={collapsed ? item.label : undefined}
                    onClick={onNavigate}
                  >
                    <Icon name={item.icon} size={18} />
                    <span className={collapsed ? 'sr-only' : undefined}>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <button
        type="button"
        className="sidebar__link sidebar__signout"
        title={collapsed ? 'Sair' : undefined}
        onClick={onSignOut}
      >
        <Icon name="logOut" size={18} />
        <span className={collapsed ? 'sr-only' : undefined}>Sair</span>
      </button>
    </aside>
  )
}
