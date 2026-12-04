import { useState } from 'react'
import { useSearchParams } from 'react-router'
import Button from '../../components/Button/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import StatCard from '../../components/StatCard/StatCard.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { goalService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { today } from '../../utils/date.js'
import { GOAL_STATUS, calcGoalProgress, calcGoalStatus } from '../../utils/finance/index.js'
import { formatCurrency } from '../../utils/format.js'
import ContributionForm from './ContributionForm.jsx'
import ContributionHistory from './ContributionHistory.jsx'
import GoalCard from './GoalCard.jsx'
import GoalForm from './GoalForm.jsx'
import './MetasPage.css'

const FILTERS = [
  { value: 'ativas', label: 'Ativas' },
  { value: 'concluidas', label: 'Concluídas' },
  { value: 'todas', label: 'Todas' },
]

const matchesFilter = (filter, goal) =>
  filter === 'todas' || (filter === 'concluidas') === (goal.status === GOAL_STATUS.COMPLETED)

/** RF14 a RF16: metas em cards, com progresso e status que se atualizam sozinhos. */
export default function MetasPage() {
  const { status, goals, mutate } = useData()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  // undefined = fechado; null = nova meta; objeto = edição. "?nova" (atalho do Dashboard) já abre o formulário
  const [editing, setEditing] = useState(() => (searchParams.has('nova') ? null : undefined))
  const [deleting, setDeleting] = useState(null)
  const [contributing, setContributing] = useState(null) // { goalId, kind }
  const [historyOf, setHistoryOf] = useState(null) // id da meta
  const [removing, setRemoving] = useState(false)

  function closeForm() {
    setEditing(undefined)
    if (!searchParams.has('nova')) return
    const params = new URLSearchParams(searchParams)
    params.delete('nova')
    setSearchParams(params, { replace: true })
  }

  const filter = FILTERS.some((f) => f.value === searchParams.get('filtro'))
    ? searchParams.get('filtro')
    : 'ativas'
  const currentDay = today()
  const withStatus = goals.map((goal) => ({
    ...goal,
    status: calcGoalStatus(goal, currentDay),
    progress: calcGoalProgress(goal.accumulated, goal.targetAmount),
  }))
  const visible = withStatus.filter((goal) => matchesFilter(filter, goal))
  const completedCount = withStatus.filter((g) => g.status === GOAL_STATUS.COMPLETED).length
  const totalSaved = goals.reduce((sum, goal) => sum + Math.max(goal.accumulated, 0), 0)

  async function confirmDelete() {
    setRemoving(true)
    try {
      await mutate(() => goalService.remove(deleting.id))
      toast.success('Meta excluída.')
      setDeleting(null)
    } catch {
      toast.error('Não foi possível excluir a meta. Tente novamente.')
    } finally {
      setRemoving(false)
    }
  }

  const newButton = (
    <Button icon={<Icon name="plus" size={18} />} onClick={() => setEditing(null)}>
      Nova meta
    </Button>
  )

  let content
  if (status === 'loading') {
    content = (
      <div className="goals-grid" role="status" aria-busy="true" aria-label="Carregando metas">
        {[1, 2, 3, 4].map((key) => (
          <Skeleton key={key} variant="rect" height={170} />
        ))}
      </div>
    )
  } else if (goals.length === 0) {
    content = (
      <EmptyState
        icon="target"
        title="Crie sua primeira meta"
        description="Defina um objetivo, como uma reserva ou uma viagem, e acompanhe quanto já guardou."
        action={newButton}
      />
    )
  } else {
    content = (
      <>
        <div className="goals-filter" role="group" aria-label="Mostrar metas">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className="goals-filter__option"
              aria-pressed={filter === value}
              onClick={() => setSearchParams(value === 'ativas' ? {} : { filtro: value })}
            >
              {label}
            </button>
          ))}
        </div>
        {visible.length === 0 ? (
          <EmptyState
            compact
            icon="target"
            title={filter === 'ativas' ? 'Nenhuma meta ativa' : 'Nenhuma meta concluída ainda'}
            description={
              filter === 'ativas'
                ? 'Todas as suas metas foram concluídas. Que tal uma nova?'
                : undefined
            }
            action={
              filter === 'ativas' ? (
                newButton
              ) : (
                <Button variant="secondary" onClick={() => setSearchParams({})}>
                  Ver metas ativas
                </Button>
              )
            }
          />
        ) : (
          <div className="goals-grid">
            {visible.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                today={currentDay}
                onEdit={() => setEditing(goal)}
                onDelete={() => setDeleting(goal)}
                onContribute={(kind) => setContributing({ goalId: goal.id, kind })}
                onHistory={() => setHistoryOf(goal.id)}
              />
            ))}
          </div>
        )}
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Metas financeiras"
        subtitle="Defina e acompanhe seus objetivos"
        actions={newButton}
      />

      {status === 'ready' && goals.length > 0 && (
        <div className="goals-stats">
          <StatCard label="Metas ativas" icon="target" tone="primary">
            <p className="text-value">{withStatus.length - completedCount}</p>
          </StatCard>
          <StatCard label="Total acumulado" icon="trendingUp" tone="success">
            <p className="text-value text-income">{formatCurrency(totalSaved)}</p>
          </StatCard>
          <StatCard label="Concluídas" icon="checkCircle" tone="warning">
            <p className="text-value">{completedCount}</p>
          </StatCard>
        </div>
      )}

      {content}

      {editing !== undefined && (
        <GoalForm key={editing?.id ?? 'nova'} goal={editing} onClose={closeForm} />
      )}

      {/* A meta vem sempre do estado global, para mostrar o acumulado atualizado */}
      {contributing && withStatus.some((g) => g.id === contributing.goalId) && (
        <ContributionForm
          goal={withStatus.find((g) => g.id === contributing.goalId)}
          kind={contributing.kind}
          onClose={() => setContributing(null)}
        />
      )}
      {historyOf && withStatus.some((g) => g.id === historyOf) && (
        <ContributionHistory
          goal={withStatus.find((g) => g.id === historyOf)}
          onClose={() => setHistoryOf(null)}
          onAdd={() => {
            setContributing({ goalId: historyOf, kind: 'APORTE' })
            setHistoryOf(null)
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir meta?"
        message={
          deleting ? `A meta "${deleting.name}" e o histórico de aportes serão excluídos.` : ''
        }
        confirmLabel="Excluir"
        tone="danger"
        loading={removing}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      >
        <p className="goals-delete-note">
          As transações dos aportes continuam no seu extrato, porque foram movimentações reais.
        </p>
      </ConfirmDialog>
    </>
  )
}
