import { useRef, useState } from 'react'
import Button from '../../components/Button/Button.jsx'
import DateInput from '../../components/DateInput/DateInput.jsx'
import Input from '../../components/Input/Input.jsx'
import Modal from '../../components/Modal/Modal.jsx'
import MoneyInput from '../../components/MoneyInput/MoneyInput.jsx'
import Select from '../../components/Select/Select.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import TypeToggle from '../../components/TypeToggle/TypeToggle.jsx'
import { billService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { focusFirstError } from '../../utils/validation.js'

const TYPES = [
  { value: 'PAGAR', label: 'A pagar', tone: 'danger' },
  { value: 'RECEBER', label: 'A receber', tone: 'success' },
]
// A pagar usa categorias de despesa; a receber, de receita
const CATEGORY_TYPE = { PAGAR: 'SAIDA', RECEBER: 'ENTRADA' }

/** RN25.1 e RN25.2: todos os campos obrigatórios e valor maior que zero. */
function validate({ description, amount, dueDate, categoryId }) {
  const errors = {}
  if (!description.trim()) errors.description = 'Informe a descrição.'
  if (!(amount > 0)) errors.amount = 'Informe um valor maior que zero.'
  if (!dueDate) errors.dueDate = 'Informe o vencimento.'
  if (!categoryId) errors.categoryId = 'Escolha a categoria.'
  return errors
}

/**
 * Modal para cadastrar (RF25) ou editar uma conta a pagar ou a receber.
 * @param {{ bill: object | null, onClose: () => void }} props `bill` null = nova conta
 */
export default function BillForm({ bill, onClose }) {
  const { categories, mutate } = useData()
  const toast = useToast()
  const descriptionRef = useRef(null)
  const isNew = !bill

  const [values, setValues] = useState(() => ({
    type: bill?.type ?? 'PAGAR',
    description: bill?.description ?? '',
    amount: bill?.amount ?? null,
    dueDate: bill?.dueDate ?? '',
    categoryId: bill?.categoryId ?? '',
    recurring: bill?.recurring ?? false,
  }))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const categoryOptions = categories
    .filter((c) => c.type === CATEGORY_TYPE[values.type] && !c.isSystem)
    .map((c) => ({ value: c.id, label: c.name }))

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  function changeType(type) {
    // A categoria escolhida só continua se for do novo tipo
    const keep = categories.some(
      (c) => c.id === values.categoryId && c.type === CATEGORY_TYPE[type],
    )
    setValues((current) => ({ ...current, type, categoryId: keep ? current.categoryId : '' }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const found = validate(values)
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length > 0) return focusFirstError(form, found)

    setSaving(true)
    try {
      const input = { ...values, description: values.description.trim() }
      await mutate(() => (isNew ? billService.create(input) : billService.update(bill.id, input)))
      toast.success(isNew ? 'Conta cadastrada.' : 'Conta atualizada.')
      onClose()
    } catch (error) {
      setSaving(false)
      if (error.fields) {
        setErrors(error.fields)
        focusFirstError(form, error.fields)
      } else {
        setFormError('Não foi possível salvar a conta. Tente novamente.')
      }
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'Nova conta' : 'Editar conta'}
      description="Contas a pagar e a receber"
      size="sm"
      initialFocusRef={descriptionRef}
    >
      <form className="bill-form" noValidate onSubmit={handleSubmit}>
        <TypeToggle
          legend="Tipo de conta"
          name="type"
          options={TYPES}
          value={values.type}
          onChange={changeType}
        />
        <Input
          ref={descriptionRef}
          name="description"
          label="Descrição"
          placeholder="Ex.: Aluguel, conta de luz, cliente"
          maxLength={120}
          value={values.description}
          error={errors.description}
          onChange={(event) => update('description', event.target.value)}
        />
        <div className="bill-form__row">
          <MoneyInput
            name="amount"
            label="Valor"
            value={values.amount}
            error={errors.amount}
            onChange={(amount) => update('amount', amount)}
          />
          <DateInput
            name="dueDate"
            label="Vencimento"
            value={values.dueDate}
            error={errors.dueDate}
            onChange={(event) => update('dueDate', event.target.value)}
          />
        </div>
        <Select
          name="categoryId"
          label="Categoria"
          placeholder="Escolha a categoria"
          options={categoryOptions}
          value={values.categoryId}
          error={errors.categoryId}
          onChange={(event) => update('categoryId', event.target.value)}
        />
        <label className="bill-form__check">
          <input
            type="checkbox"
            checked={values.recurring}
            onChange={(event) => update('recurring', event.target.checked)}
          />
          <span>
            <strong>Repete todo mês</strong>
            Ao pagar, a conta do mês seguinte é criada automaticamente.
          </span>
        </label>

        {formError && (
          <p className="bill-form__error" role="alert">
            {formError}
          </p>
        )}

        <div className="bill-form__actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            {isNew ? 'Cadastrar conta' : 'Salvar alterações'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
