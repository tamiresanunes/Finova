import { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router'
import { useAuth } from '../../auth/useAuth.js'
import Button from '../../components/Button/Button.jsx'
import AlertsBell from '../../alerts/AlertsBell.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import { PATHS } from '../../routes/paths.js'
import { useData } from '../../store/useData.js'
import Sidebar from './Sidebar.jsx'
import './AppLayout.css'

const COLLAPSED_KEY = 'finova:sidebar-collapsed'
const SIDEBAR_ID = 'menu-principal'

// Abaixo desta largura o menu vira uma gaveta sobre o conteúdo
const isDrawerMode = () => window.matchMedia?.('(max-width: 1023px)').matches ?? false

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

/** Estrutura das páginas internas: menu lateral, barra superior e conteúdo. */
export default function AppLayout() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const { status, reload, settings } = useData()
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_KEY, String(collapsed))
    } catch {
      // Sem armazenamento: a preferência vale só nesta visita
    }
  }, [collapsed])

  // Preferência "Animações" (Configurações): desligada zera as durações de transição
  useEffect(() => {
    const root = document.documentElement
    if (settings.animations) delete root.dataset.motion
    else root.dataset.motion = 'off'
    return () => delete root.dataset.motion
  }, [settings.animations])

  useEffect(() => {
    if (!drawerOpen) return undefined
    const closeOnEscape = (event) => event.key === 'Escape' && setDrawerOpen(false)
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [drawerOpen])

  function toggleMenu() {
    if (isDrawerMode()) setDrawerOpen((open) => !open)
    else setCollapsed((value) => !value)
  }

  function handleSignOut() {
    signOut()
    navigate(PATHS.login, { replace: true })
  }

  const menuExpanded = isDrawerMode() ? drawerOpen : !collapsed

  return (
    <div
      className="app-layout"
      data-collapsed={collapsed || undefined}
      data-drawer-open={drawerOpen || undefined}
    >
      <a href="#conteudo" className="app-layout__skip-link">
        Pular para o conteúdo
      </a>

      <Sidebar
        id={SIDEBAR_ID}
        collapsed={collapsed && !drawerOpen}
        onNavigate={() => setDrawerOpen(false)}
        onSignOut={handleSignOut}
      />

      {drawerOpen && (
        <div
          className="app-layout__backdrop"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <div className="app-layout__main">
        <header className="app-layout__topbar">
          <Button
            variant="ghost"
            size="sm"
            icon={<Icon name="panelLeft" size={18} />}
            aria-label={menuExpanded ? 'Recolher menu' : 'Abrir menu'}
            aria-controls={SIDEBAR_ID}
            aria-expanded={menuExpanded}
            onClick={toggleMenu}
          />
          <AlertsBell />
        </header>

        <main id="conteudo" className="app-layout__content" tabIndex={-1}>
          {/* Se os dados não carregarem, nenhuma tela funciona: mostra a falha e a nova tentativa */}
          {status === 'error' ? <LoadError onRetry={reload} /> : <Outlet />}
        </main>
      </div>
    </div>
  )
}
