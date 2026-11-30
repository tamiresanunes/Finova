import Icon from '../components/Icon/Icon.jsx'
import { INSIGHT_TYPE } from '../utils/finance/index.js'
import './insights.css'

const ICONS = {
  [INSIGHT_TYPE.CATEGORY_VARIATION]: 'trendingUp',
  [INSIGHT_TYPE.TOP_EXPENSE]: 'reports',
  [INSIGHT_TYPE.SAVINGS_RATE]: 'budget',
  [INSIGHT_TYPE.MONTH_PROJECTION]: 'bills',
  [INSIGHT_TYPE.GOAL_PACE]: 'target',
  [INSIGHT_TYPE.RECURRING]: 'repeat',
  [INSIGHT_TYPE.POSITIVE]: 'checkCircle',
}

/** Mensagem quando ainda não há dados suficientes para nenhum insight. */
export function NoInsights() {
  return (
    <p className="insight-empty">
      <Icon name="info" size={18} />
      Cadastre mais transações para receber insights.
    </p>
  )
}

/**
 * Lista de insights (RF21), cada um com um ícone do seu tipo. Eles só informam: nada é alterado.
 * @param {{ insights: object[] }} props
 */
export default function InsightList({ insights }) {
  return (
    <ul className="insight-list">
      {insights.map((insight) => (
        <li
          key={`${insight.type}-${insight.title}`}
          className={`insight-item ${insight.type === INSIGHT_TYPE.POSITIVE ? 'insight-item--positive' : ''}`}
        >
          <span className="insight-item__icon" aria-hidden="true">
            <Icon name={ICONS[insight.type] ?? 'info'} size={16} />
          </span>
          <span>
            <strong>{insight.title}</strong>
            {insight.message}
          </span>
        </li>
      ))}
    </ul>
  )
}
