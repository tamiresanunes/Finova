import { Link } from 'react-router'
import Badge from '../../components/Badge/Badge.jsx'
import '../../components/Button/Button.css'
import Card from '../../components/Card/Card.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import ProgressBar from '../../components/ProgressBar/ProgressBar.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { PATHS } from '../../routes/paths.js'
import { GOAL_STATUS } from '../../utils/finance/index.js'
import { formatCurrency } from '../../utils/format.js'

const LIMIT = 3

const STATUS_BADGE = {
  [GOAL_STATUS.ON_TRACK]: { tone: 'success', label: 'Em dia' },
  [GOAL_STATUS.LATE]: { tone: 'warning', label: 'Atrasada' },
}

/**
 * RF06: até 3 metas ativas (não concluídas), com progresso e status (RN06.1 e RN06.2).
 * As metas vêm de GET /goals?status=active, já com o acumulado e o status (carregadas pela página).
 * @param {{ goals: ReturnType<typeof import('../../store/useLoad.js').useLoad> }} props
 */
export default function GoalsSummary({ goals }) {
  const active = (goals.data ?? []).slice(0, LIMIT)

  let content
  if (goals.status === 'error') {
    content = <LoadError title="Não foi possível carregar as metas" onRetry={goals.retry} />
  } else if (!goals.data) {
    content = <Skeleton height={40} lines={LIMIT} />
  } else if (active.length === 0) {
    content = (
      <EmptyState
        compact
        icon="target"
        title="Nenhuma meta ativa"
        description="Defina um objetivo e acompanhe quanto já guardou."
        action={
          <Link to={`${PATHS.metas}?nova`} className="button button--secondary button--sm">
            Criar meta
          </Link>
        }
      />
    )
  } else {
    content = (
      <ul className="goals-list">
        {active.map((goal) => {
          const badge = STATUS_BADGE[goal.status]
          return (
            <li key={goal.id} className="goals-list__item">
              <div className="goals-list__header">
                <span className="goals-list__name">{goal.name}</span>
                <Badge tone={badge.tone}>{badge.label}</Badge>
              </div>
              <ProgressBar
                value={goal.accumulated}
                max={goal.targetAmount}
                label={`Progresso da meta ${goal.name}`}
                tone={goal.status === GOAL_STATUS.LATE ? 'warning' : 'primary'}
              />
              <p className="goals-list__amounts">
                {formatCurrency(goal.accumulated)} de {formatCurrency(goal.targetAmount)}
              </p>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <Card title="Metas" titleAs="h2" actions={<Link to={PATHS.metas}>Ver todas</Link>}>
      {content}
    </Card>
  )
}
