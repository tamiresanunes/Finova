import AlertList, { NoAlerts } from '../../alerts/AlertList.jsx'
import Card from '../../components/Card/Card.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'

const MAX_VISIBLE = 3

/**
 * RF07: os alertas mais importantes no Dashboard, críticos primeiro.
 * @param {{ alerts: object[], loading: boolean }} props
 */
export default function AlertsCard({ alerts, loading }) {
  const visible = alerts.slice(0, MAX_VISIBLE)
  const hidden = alerts.length - visible.length

  let content
  if (loading) content = <Skeleton height={56} lines={3} />
  else if (alerts.length === 0) content = <NoAlerts />
  else {
    content = (
      <>
        <AlertList alerts={visible} />
        {hidden > 0 && (
          <p className="alerts-more">
            + {hidden} {hidden === 1 ? 'alerta' : 'alertas'} no sino do topo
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
