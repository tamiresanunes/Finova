import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import Button from '../../components/Button/Button.jsx'
import Card from '../../components/Card/Card.jsx'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import MonthSelector from '../../components/MonthSelector/MonthSelector.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { budgetService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { formatMonth, monthOf, today } from '../../utils/date.js'
import { formatCurrency } from '../../utils/format.js'
import BudgetEditor from './BudgetEditor.jsx'
import './OrcamentoPage.css'

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** RF23: limites de gasto por categoria de despesa em cada mês. */
export default function OrcamentoPage() {
  const { categories, mutate } = useData()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const month = MONTH.test(searchParams.get('mes') ?? '')
    ? searchParams.get('mes')
    : monthOf(today())

  // Limites do mês: { month, items } para não mostrar os de outro mês enquanto carrega
  const [loaded, setLoaded] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(false)
  const [confirmCopy, setConfirmCopy] = useState(false)
  const [copying, setCopying] = useState(false)

  useEffect(() => {
    let active = true
    budgetService
      .list(month)
      .then((items) => active && setLoaded({ month, items }))
      .catch(() => active && setLoadError(true))
    return () => {
      active = false
    }
  }, [month, version])

  const budgets = loaded?.month === month ? loaded.items : null
  const refresh = () => {
    setLoadError(false)
    setVersion((v) => v + 1)
  }

  // RN23: só categorias de despesa; "Metas/Reserva" não tem orçamento
  const expenseCategories = categories.filter((c) => c.type === 'SAIDA' && !c.isSystem)
  const categoryById = new Map(categories.map((c) => [c.id, c]))

  function changeMonth(value) {
    setEditing(false)
    setSearchParams(value === monthOf(today()) ? {} : { mes: value }, { replace: true })
  }

  async function copyPrevious() {
    setConfirmCopy(false)
    setCopying(true)
    try {
      await mutate(() => budgetService.copyPrevious(month))
      toast.success('Orçamento copiado do mês anterior.')
      setEditing(false)
      refresh()
    } catch (error) {
      toast.error(
        error.status === 404
          ? 'O mês anterior não tem orçamento para copiar.'
          : 'Não foi possível copiar o orçamento. Tente novamente.',
      )
    } finally {
      setCopying(false)
    }
  }

  // RN23.3: pede confirmação se o mês já tem limites
  const requestCopy = () => (budgets?.length ? setConfirmCopy(true) : copyPrevious())

  const copyButton = (
    <Button variant="secondary" loading={copying} onClick={requestCopy}>
      Copiar do mês anterior
    </Button>
  )

  let content
  if (loadError) {
    content = (
      <EmptyState
        icon="alertCircle"
        title="Não foi possível carregar o orçamento"
        action={
          <Button variant="secondary" onClick={refresh}>
            Tentar novamente
          </Button>
        }
      />
    )
  } else if (!budgets) {
    content = <Skeleton variant="rect" height={280} />
  } else if (editing) {
    content = (
      <BudgetEditor
        key={month}
        month={month}
        categories={expenseCategories}
        budgets={budgets}
        onSaved={() => {
          setEditing(false)
          refresh()
        }}
        onCancel={() => setEditing(false)}
      />
    )
  } else if (budgets.length === 0) {
    content = (
      <EmptyState
        icon="budget"
        title={`Nenhum orçamento em ${formatMonth(month)}`}
        description="Defina quanto você pode gastar em cada categoria para acompanhar seus gastos."
        action={
          <div className="budget-empty__actions">
            <Button onClick={() => setEditing(true)}>Definir orçamento</Button>
            {copyButton}
          </div>
        }
      />
    )
  } else {
    const total = budgets.reduce((sum, b) => sum + b.limit, 0)
    content = (
      <Card
        title={`Limites de ${formatMonth(month)}`}
        titleAs="h2"
        actions={<span className="budget-editor__total">Total: {formatCurrency(total)}</span>}
      >
        <ul className="budget-list">
          {budgets.map((budget) => {
            const category = categoryById.get(budget.categoryId)
            return (
              <li key={budget.id} className="budget-list__item">
                <span
                  className="budget-dot"
                  style={{ backgroundColor: category?.color }}
                  aria-hidden="true"
                />
                <span className="budget-list__name">{category?.name ?? '—'}</span>
                <span className="budget-list__limit">{formatCurrency(budget.limit)}</span>
              </li>
            )
          })}
        </ul>
      </Card>
    )
  }

  return (
    <>
      <PageHeader
        title="Orçamento mensal"
        subtitle="Defina quanto pode gastar em cada categoria"
        actions={
          <>
            <MonthSelector value={month} onChange={changeMonth} />
            {!editing && budgets?.length > 0 && (
              <>
                {copyButton}
                <Button icon={<Icon name="pencil" size={16} />} onClick={() => setEditing(true)}>
                  Editar orçamento
                </Button>
              </>
            )}
          </>
        }
      />
      {content}

      <ConfirmDialog
        open={confirmCopy}
        title="Substituir o orçamento?"
        message={`${formatMonth(month)} já tem limites. Eles serão trocados pelos do mês anterior.`}
        confirmLabel="Copiar"
        onConfirm={copyPrevious}
        onCancel={() => setConfirmCopy(false)}
      />
    </>
  )
}
