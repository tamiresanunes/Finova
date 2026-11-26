import { Link } from 'react-router'
import Card from '../../components/Card/Card.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { SEVERITY, generateAlerts } from '../../utils/finance/index.js'

const MAX_VISIBLE = 3

/**
 * RF07: alertas gerados a partir dos dados, críticos primeiro.
 * Dispensar alertas e o sino no cabeçalho entram na FE22.
 * @param {{ data: object, today: string, loading: boolean }} props
 *   `data` = { transactions, categories, budgets, bills, goals }
 */
export default function AlertsCard({ data, today, loading }) {
  const alerts = loading ? [] : generateAlerts(data, today)
  const visible = alerts.slice(0, MAX_VISIBLE)
  const hidden = alerts.length - visible.length

  let content
  if (loading) {
    content = <Skeleton height={56} lines={3} />
  } else if (alerts.length === 0) {
    content = (
      <p className="alert-item alert-item--ok">
        <Icon name="checkCircle" size={18} />
        <span>
          <strong>Tudo em ordem</strong>
          Nenhum alerta por enquanto. Continue assim!
        </span>
      </p>
    )
  } else {
    content = (
      <>
        <ul className="alerts-list">
          {visible.map((alert) => {
            const critical = alert.severity === SEVERITY.CRITICAL
            return (
              <li
                key={alert.key}
                className={`alert-item ${critical ? 'alert-item--critical' : 'alert-item--warning'}`}
              >
                <Icon name={critical ? 'alertCircle' : 'alertTriangle'} size={18} />
                <span>
                  <strong>
                    <span className="sr-only">{critical ? 'Crítico: ' : 'Atenção: '}</span>
                    {alert.title}
                  </strong>
                  {alert.message} <Link to={alert.link}>Ver</Link>
                </span>
              </li>
            )
          })}
        </ul>
        {hidden > 0 && (
          <p className="alerts-more">
            + {hidden} {hidden === 1 ? 'alerta' : 'alertas'}
          </p>
        )}
      </>
    )
  }

  return (
    <Card title="Alertas" titleAs="h2" className="alerts-card">
      {content}
    </Card>
  )
}
