import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../components/Icon/Icon.jsx'
import { useData } from '../store/useData.js'
import AlertList, { NoAlerts } from './AlertList.jsx'
import './alerts.css'

/** Sino no cabeçalho: mostra quantos alertas estão ativos e abre a lista completa. */
export default function AlertsBell() {
  const { alerts, status } = useData()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const count = status === 'ready' ? alerts.length : 0

  // Fecha com Esc (devolvendo o foco ao sino) ou com clique fora
  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    function onMouseDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onMouseDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onMouseDown)
    }
  }, [open])

  return (
    <div className="alerts-bell" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="alerts-bell__button"
        aria-label={count === 0 ? 'Alertas: nenhum ativo' : `Alertas: ${count} ativos`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="bell" size={18} />
        {count > 0 && (
          <span className="alerts-bell__count" aria-hidden="true">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <section id={panelId} className="alerts-bell__panel" aria-label="Painel de alertas">
          <h2 className="alerts-bell__title">Alertas</h2>
          {count === 0 ? (
            <NoAlerts />
          ) : (
            <AlertList alerts={alerts} onNavigate={() => setOpen(false)} />
          )}
        </section>
      )}
    </div>
  )
}
