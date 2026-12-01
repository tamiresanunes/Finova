import Card from '../components/Card/Card.jsx'
import Skeleton from '../components/Skeleton/Skeleton.jsx'
import { useData } from '../store/useData.js'
import { generateInsights } from '../utils/finance/index.js'
import InsightList, { NoInsights } from './InsightList.jsx'

/**
 * Bloco de insights do mês (RF21), calculados a partir dos dados do estado global.
 * @param {{ month: string, today: string, limit?: number, title?: string, actions?: React.ReactNode }} props
 */
export default function InsightsCard({ month, today, limit, title = 'Insights', actions }) {
  const { status, transactions, categories, goals } = useData()
  const insights =
    status === 'ready'
      ? generateInsights({ transactions, categories, goals }, month, today, limit)
      : []

  let content
  if (status === 'loading') content = <Skeleton height={40} lines={2} />
  else if (insights.length === 0) content = <NoInsights />
  else content = <InsightList insights={insights} />

  return (
    <Card title={title} titleAs="h2" className="insights-card" actions={actions}>
      {content}
    </Card>
  )
}
