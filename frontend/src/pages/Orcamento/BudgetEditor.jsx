import { useState } from 'react'
import Button from '../../components/Button/Button.jsx'
import Card from '../../components/Card/Card.jsx'
import MoneyInput from '../../components/MoneyInput/MoneyInput.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { budgetService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { formatMonth } from '../../utils/date.js'
import { formatCurrency } from '../../utils/format.js'
import { focusFirstError } from '../../utils/validation.js'

/**
 * RF23: limite de gasto por categoria de despesa no mês. Campo vazio = categoria sem orçamento.
 * @param {{
 *   month: string, categories: object[], budgets: { category: { id: string }, limit: number }[],
 *   onChange?: () => void, onSaved: () => void, onCancel: () => void,
 * }} props `onChange` avisa que algum limite mudou; `categories` só as de despesa, sem "Metas/Reserva"
 */
export default function BudgetEditor({ month, categories, budgets, onChange, onSaved, onCancel }) {
  const { mutate } = useData()
  const toast = useToast()
  const [limits, setLimits] = useState(() =>
    Object.fromEntries(budgets.map((item) => [item.category.id, item.limit])),
  )
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const total = Object.values(limits).reduce((sum, value) => sum + (value ?? 0), 0)

  function change(categoryId, value) {
    setLimits((current) => ({ ...current, [categoryId]: value }))
    setErrors((current) => ({ ...current, [categoryId]: undefined }))
    onChange?.()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    // RN23.1: limite maior que zero; vazio fica de fora
    const items = Object.entries(limits)
      .filter(([, limit]) => limit !== null && limit !== undefined)
      .map(([categoryId, limit]) => ({ categoryId, limit }))
    const found = Object.fromEntries(
      items
        .filter((i) => !(i.limit > 0))
        .map((i) => [i.categoryId, 'Informe um limite maior que zero.']),
    )
    setErrors(found)
    if (Object.keys(found).length > 0) return focusFirstError(form, found)

    setSaving(true)
    try {
      await mutate(() => budgetService.save(month, items))
      toast.success('Orçamento salvo.')
      onSaved()
    } catch (error) {
      setSaving(false)
      if (error.fields) {
        setErrors(error.fields)
        focusFirstError(form, error.fields)
      } else {
        toast.error('Não foi possível salvar o orçamento. Tente novamente.')
      }
    }
  }

  return (
    <Card
      title={`Limites de ${formatMonth(month)}`}
      titleAs="h2"
      actions={<span className="budget-editor__total">Total: {formatCurrency(total)}</span>}
    >
      <form className="budget-editor" noValidate onSubmit={handleSubmit}>
        <p className="budget-editor__help">
          Deixe em branco as categorias que não terão limite neste mês.
        </p>
        <ul className="budget-editor__list">
          {categories.map((category) => (
            <li key={category.id} className="budget-editor__row">
              <span className="budget-editor__name" aria-hidden="true">
                <span className="budget-dot" style={{ backgroundColor: category.color }} />
                {category.name}
              </span>
              <MoneyInput
                name={category.id}
                label={`Limite de ${category.name}`}
                hideLabel
                value={limits[category.id] ?? null}
                error={errors[category.id]}
                placeholder="Sem limite"
                onChange={(value) => change(category.id, value)}
              />
              <Button
                variant="ghost"
                size="sm"
                disabled={!limits[category.id]}
                aria-label={`Remover limite de ${category.name}`}
                onClick={() => change(category.id, null)}
              >
                Remover
              </Button>
            </li>
          ))}
        </ul>
        <div className="budget-editor__actions">
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            Salvar orçamento
          </Button>
        </div>
      </form>
    </Card>
  )
}
