import { useState } from 'react'
import { Link } from 'react-router'
import Icon from '../components/Icon/Icon.jsx'
import { useToast } from '../components/Toast/useToast.js'
import { alertService } from '../services/index.js'
import { useData } from '../store/useData.js'
import { SEVERITY } from '../utils/finance/index.js'
import './alerts.css'

/** Mensagem positiva quando não há alertas. */
export function NoAlerts() {
  return (
    <p className="alert-item alert-item--ok">
      <Icon name="checkCircle" size={18} />
      <span>
        <strong>Tudo em ordem</strong>
        Nenhum alerta por enquanto. Continue assim!
      </span>
    </p>
  )
}

/**
 * Lista de alertas com link para a tela relacionada e botão "Dispensar" (RN07.5).
 * O alerta dispensado não volta no mesmo mês.
 * @param {{ alerts: object[], onNavigate?: () => void }} props
 */
export default function AlertList({ alerts, onNavigate }) {
  const { mutate } = useData()
  const toast = useToast()
  const [dismissing, setDismissing] = useState(null)

  async function dismiss(alert) {
    setDismissing(alert.key)
    try {
      await mutate(() => alertService.dismiss(alert.key))
      toast.success('Alerta dispensado. Ele não volta neste mês.')
    } catch {
      toast.error('Não foi possível dispensar o alerta. Tente novamente.')
    } finally {
      setDismissing(null)
    }
  }

  return (
    <ul className="alerts-list">
      {alerts.map((alert) => {
        const critical = alert.severity === SEVERITY.CRITICAL
        return (
          <li
            key={alert.key}
            className={`alert-item ${critical ? 'alert-item--critical' : 'alert-item--warning'}`}
          >
            <Icon name={critical ? 'alertCircle' : 'alertTriangle'} size={18} />
            <span className="alert-item__text">
              <strong>
                <span className="sr-only">{critical ? 'Crítico: ' : 'Atenção: '}</span>
                {alert.title}
              </strong>
              {alert.message}
              <span className="alert-item__actions">
                <Link to={alert.link} onClick={onNavigate}>
                  Ver
                </Link>
                <button
                  type="button"
                  className="alert-item__dismiss"
                  disabled={dismissing === alert.key}
                  aria-label={`Dispensar alerta: ${alert.title}`}
                  onClick={() => dismiss(alert)}
                >
                  Dispensar
                </button>
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
