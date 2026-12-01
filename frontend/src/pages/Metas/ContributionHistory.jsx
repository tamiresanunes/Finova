import { useEffect, useState } from 'react'
import Badge from '../../components/Badge/Badge.jsx'
import Button from '../../components/Button/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import Modal from '../../components/Modal/Modal.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { goalService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { formatCurrency, formatDate } from '../../utils/format.js'

const describe = (c) =>
  `${c.amount < 0 ? 'Resgate' : 'Aporte'} de ${formatCurrency(Math.abs(c.amount))} em ${formatDate(c.date)}`

/**
 * Histórico de aportes e resgates de uma meta, do mais recente para o mais antigo.
 * Excluir um item também exclui a transação ligada a ele.
 * @param {{ goal: object, onClose: () => void, onAdd: () => void }} props
 */
export default function ContributionHistory({ goal, onClose, onAdd }) {
  const { mutate } = useData()
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)

  // Recarrega quando o acumulado muda (aporte, resgate ou exclusão em outra tela)
  useEffect(() => {
    let active = true
    goalService
      .listContributions(goal.id)
      .then((list) => active && setItems(list))
      .catch(() => active && setLoadError(true))
    return () => {
      active = false
    }
  }, [goal.id, goal.accumulated])

  async function confirmRemove() {
    setBusy(true)
    try {
      await mutate(() => goalService.removeContribution(goal.id, removing.id))
      toast.success(removing.amount < 0 ? 'Resgate excluído.' : 'Aporte excluído.')
      setRemoving(null)
    } catch {
      toast.error('Não foi possível excluir. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  let content
  if (loadError) {
    content = <p role="alert">Não foi possível carregar o histórico.</p>
  } else if (!items) {
    content = <Skeleton height={44} lines={3} />
  } else if (items.length === 0) {
    content = (
      <EmptyState
        compact
        title="Nenhum aporte ainda"
        description="Os aportes e resgates desta meta aparecem aqui."
        action={
          <Button variant="secondary" onClick={onAdd}>
            Adicionar aporte
          </Button>
        }
      />
    )
  } else {
    content = (
      <ul className="history-list" aria-label={`Histórico da meta ${goal.name}`}>
        {items.map((c) => {
          const withdrawal = c.amount < 0
          return (
            <li key={c.id} className="history-list__item">
              <div className="history-list__text">
                <span className="history-list__date">{formatDate(c.date)}</span>
                <span className="history-list__tags">
                  <Badge tone={withdrawal ? 'warning' : 'success'}>
                    {withdrawal ? 'Resgate' : 'Aporte'}
                  </Badge>
                  <span>{c.source === 'TRANSACAO' ? 'Do saldo' : 'Manual'}</span>
                </span>
              </div>
              <span className={withdrawal ? 'text-expense' : 'text-income'}>
                {withdrawal ? '−' : '+'}
                {formatCurrency(Math.abs(c.amount))}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="goal-card__delete"
                icon={<Icon name="trash" size={16} />}
                aria-label={`Excluir ${describe(c)}`}
                onClick={() => setRemoving(c)}
              />
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <>
      <Modal open onClose={onClose} title="Histórico de aportes" description={goal.name} size="sm">
        {content}
      </Modal>
      <ConfirmDialog
        open={Boolean(removing)}
        title={removing?.amount < 0 ? 'Excluir resgate?' : 'Excluir aporte?'}
        message={removing ? describe(removing) : ''}
        confirmLabel="Excluir"
        tone="danger"
        loading={busy}
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      >
        {removing?.transactionId && (
          <p className="goals-delete-note">
            A transação ligada a este {removing.amount < 0 ? 'resgate' : 'aporte'} também será
            excluída do extrato, e o saldo será recalculado.
          </p>
        )}
      </ConfirmDialog>
    </>
  )
}
