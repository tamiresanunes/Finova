import { useCallback } from 'react'
import Card from '../components/Card/Card.jsx'
import LoadError from '../components/LoadError/LoadError.jsx'
import Skeleton from '../components/Skeleton/Skeleton.jsx'
import { insightService } from '../services/index.js'
import { useData } from '../store/useData.js'
import { useLoad } from '../store/useLoad.js'
import InsightList, { NoInsights } from './InsightList.jsx'

/**
 * Bloco de insights do mês (RF21), calculados pela API. Busca de novo a cada alteração.
 * @param {{ month: string, limit?: number, title?: string, actions?: React.ReactNode }} props
 */
export default function InsightsCard({ month, limit, title = 'Insights', actions }) {
  const { changes } = useData()
  const load = useCallback(() => insightService.list({ month, limit }), [month, limit])
  const { status, data, retry } = useLoad(load, changes)

  let content
  if (status === 'error') {
    content = <LoadError title="Não foi possível carregar os insights" onRetry={retry} />
  } else if (!data) content = <Skeleton height={40} lines={2} />
  else if (data.length === 0) content = <NoInsights />
  else content = <InsightList insights={data} />

  return (
    <Card title={title} titleAs="h2" className="insights-card" actions={actions}>
      {content}
    </Card>
  )
}
