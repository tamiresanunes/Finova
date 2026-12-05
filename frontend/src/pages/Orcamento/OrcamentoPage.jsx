import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import Button from '../../components/Button/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import MonthSelector from '../../components/MonthSelector/MonthSelector.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { budgetService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { useLoad } from '../../store/useLoad.js'
import { formatMonth, monthOf, today } from '../../utils/date.js'
import BudgetEditor from './BudgetEditor.jsx'
import BudgetUsage from './BudgetUsage.jsx'
import './OrcamentoPage.css'

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** RF23 e RF24: limites de gasto por categoria de despesa em cada mês e quanto já foi gasto. */
export default function OrcamentoPage() {
  const { categories, changes, mutate } = useData()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const month = MONTH.test(searchParams.get('mes') ?? '')
    ? searchParams.get('mes')
    : monthOf(today())

  // Uso do orçamento do mês, buscado de novo a cada alteração (transação, limite, cópia)
  const load = useCallback(() => budgetService.get(month), [month])
  const budget = useLoad(load, changes)
  const [editing, setEditing] = useState(false)
  // Edição com mudanças ainda não salvas e o mês para onde o usuário quer ir
  const [dirty, setDirty] = useState(false)
  const [pendingMonth, setPendingMonth] = useState(null)
  const [confirmCopy, setConfirmCopy] = useState(false)
  const [copying, setCopying] = useState(false)

  // Enquanto busca de novo, continua mostrando o mesmo mês; outro mês mostra o skeleton
  const usage = budget.data?.month === month ? budget.data : null
  const budgets = usage?.items ?? null

  // RN23: só categorias de despesa; "Metas/Reserva" não tem orçamento
  const expenseCategories = categories.filter((c) => c.type === 'SAIDA' && !c.isSystem)

  function stopEditing() {
    setEditing(false)
    setDirty(false)
  }

  function goToMonth(value) {
    setPendingMonth(null)
    stopEditing()
    setSearchParams(value === monthOf(today()) ? {} : { mes: value }, { replace: true })
  }

  // Trocar de mês descartaria os limites digitados: pergunta antes
  const changeMonth = (value) => (editing && dirty ? setPendingMonth(value) : goToMonth(value))

  async function copyPrevious() {
    setConfirmCopy(false)
    setCopying(true)
    try {
      await mutate(() => budgetService.copyPrevious(month))
      toast.success('Orçamento copiado do mês anterior.')
      stopEditing()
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
  if (budget.status === 'error') {
    content = <LoadError title="Não foi possível carregar o orçamento" onRetry={budget.retry} />
  } else if (!budgets) {
    content = <Skeleton variant="rect" height={280} />
  } else if (editing) {
    content = (
      <BudgetEditor
        key={month}
        month={month}
        categories={expenseCategories}
        budgets={budgets}
        onChange={() => setDirty(true)}
        onSaved={stopEditing}
        onCancel={stopEditing}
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
    content = <BudgetUsage usage={usage} />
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

      <ConfirmDialog
        open={pendingMonth !== null}
        title={`Descartar as alterações de ${formatMonth(month)}?`}
        message="Os limites que você mudou ainda não foram salvos."
        confirmLabel="Descartar"
        tone="danger"
        onConfirm={() => goToMonth(pendingMonth)}
        onCancel={() => setPendingMonth(null)}
      />
    </>
  )
}
