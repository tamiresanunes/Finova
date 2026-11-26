import Badge from '../../components/Badge/Badge.jsx'
import Button from '../../components/Button/Button.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import ProgressBar from '../../components/ProgressBar/ProgressBar.jsx'
import { diffDays } from '../../utils/date.js'
import { GOAL_STATUS } from '../../utils/finance/index.js'
import { formatCurrency, formatDate, formatPercent } from '../../utils/format.js'

const STATUS_BADGE = {
  [GOAL_STATUS.ON_TRACK]: { tone: 'success', label: 'Em dia' },
  [GOAL_STATUS.LATE]: { tone: 'warning', label: 'Atrasada' },
  [GOAL_STATUS.COMPLETED]: { tone: 'primary', label: 'Concluída' },
}

function timeLeft(goal, today) {
  if (goal.status === GOAL_STATUS.COMPLETED) return 'Concluída!'
  const days = diffDays(today, goal.deadline)
  if (days > 1) return `${days} dias restantes`
  if (days === 1) return '1 dia restante'
  if (days === 0) return 'O prazo termina hoje'
  return `Prazo encerrado há ${-days} ${days === -1 ? 'dia' : 'dias'}`
}

/**
 * Card de uma meta: progresso, quanto falta, prazo e status (RF15 e RF16).
 * @param {{
 *   goal: object, today: string, onEdit: () => void, onDelete: () => void,
 *   onContribute: (kind: 'APORTE' | 'RESGATE') => void, onHistory: () => void,
 * }} props
 *   `goal` já vem com `status` e `progress` calculados
 */
export default function GoalCard({ goal, today, onEdit, onDelete, onContribute, onHistory }) {
  const badge = STATUS_BADGE[goal.status]
  const remaining = Math.max(goal.targetAmount - goal.accumulated, 0)
  const completed = goal.status === GOAL_STATUS.COMPLETED

  return (
    <article className="goal-card" aria-labelledby={`meta-${goal.id}`}>
      <header className="goal-card__header">
        <span className="goal-card__icon" aria-hidden="true">
          <Icon name="target" size={18} />
        </span>
        <div className="goal-card__title">
          <h2 id={`meta-${goal.id}`}>{goal.name}</h2>
          <p>{timeLeft(goal, today)}</p>
        </div>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </header>

      <div className="goal-card__progress">
        <div className="goal-card__numbers">
          <strong>{formatPercent(goal.progress)}</strong>
          <span>
            {formatCurrency(goal.accumulated)} / {formatCurrency(goal.targetAmount)}
          </span>
        </div>
        <ProgressBar
          value={goal.accumulated}
          max={goal.targetAmount}
          label={`Progresso da meta ${goal.name}`}
          showValue={false}
          tone={completed ? 'success' : goal.status === GOAL_STATUS.LATE ? 'warning' : 'primary'}
        />
      </div>

      <div className="goal-card__buttons">
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon name="plus" size={16} />}
          aria-label={`Adicionar aporte na meta ${goal.name}`}
          onClick={() => onContribute('APORTE')}
        >
          Adicionar aporte
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Resgatar da meta ${goal.name}`}
          disabled={goal.accumulated <= 0}
          onClick={() => onContribute('RESGATE')}
        >
          Resgatar
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Histórico da meta ${goal.name}`}
          onClick={onHistory}
        >
          Histórico
        </Button>
      </div>

      <footer className="goal-card__footer">
        <span>{completed ? 'Meta alcançada' : `Faltam ${formatCurrency(remaining)}`}</span>
        <span>Prazo: {formatDate(goal.deadline)}</span>
        <span className="goal-card__actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<Icon name="pencil" size={16} />}
            aria-label={`Editar meta ${goal.name}`}
            onClick={onEdit}
          />
          <Button
            variant="ghost"
            size="sm"
            className="goal-card__delete"
            icon={<Icon name="trash" size={16} />}
            aria-label={`Excluir meta ${goal.name}`}
            onClick={onDelete}
          />
        </span>
      </footer>
    </article>
  )
}
