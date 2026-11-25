import { useRef, useState } from 'react'
import Button from '../components/Button/Button.jsx'
import DateInput from '../components/DateInput/DateInput.jsx'
import Icon from '../components/Icon/Icon.jsx'
import Input from '../components/Input/Input.jsx'
import Modal from '../components/Modal/Modal.jsx'
import MoneyInput from '../components/MoneyInput/MoneyInput.jsx'
import Select from '../components/Select/Select.jsx'
import { useToast } from '../components/Toast/useToast.js'
import { transactionService } from '../services/index.js'
import { useData } from '../store/useData.js'
import { today } from '../utils/date.js'
import { focusFirstError } from '../utils/validation.js'
import './TransactionForm.css'

const TYPES = [
  { value: 'SAIDA', label: 'Despesa' },
  { value: 'ENTRADA', label: 'Receita' },
]

const emptyValues = () => ({
  type: 'SAIDA',
  description: '',
  amount: null,
  date: today(),
  categoryId: '',
})

/** RN08.1 e RN08.2: todos os campos obrigatórios e valor maior que zero. */
function validate({ description, amount, date, categoryId }) {
  const errors = {}
  if (!description.trim()) errors.description = 'Informe a descrição.'
  if (!(amount > 0)) errors.amount = 'Informe um valor maior que zero.'
  if (!date) errors.date = 'Informe a data.'
  if (!categoryId) errors.categoryId = 'Escolha a categoria.'
  return errors
}

/**
 * Modal para criar (RF08) ou editar (RF09) uma receita ou despesa.
 * Transações de aporte ou resgate de meta só mudam valor, data e descrição:
 * tipo e categoria vêm da meta.
 *
 * @param {{ transaction: object | null, onClose: () => void, onDelete: () => void }} props
 *   `transaction` null = nova transação; `onDelete` pede a confirmação de exclusão (só na edição)
 */
export default function TransactionForm({ transaction, onClose, onDelete }) {
  const { categories, mutate } = useData()
  const toast = useToast()
  const descriptionRef = useRef(null)
  const isEdit = Boolean(transaction)

  const [values, setValues] = useState(() =>
    transaction
      ? {
          type: transaction.type,
          description: transaction.description,
          amount: transaction.amount,
          date: transaction.date,
          categoryId: transaction.categoryId,
        }
      : emptyValues(),
  )
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const currentCategory = categories.find((category) => category.id === values.categoryId)
  const isGoalTransaction = Boolean(currentCategory?.isSystem)
  const categoryOptions = (
    isGoalTransaction
      ? [currentCategory]
      : categories.filter((category) => category.type === values.type && !category.isSystem)
  ).map((category) => ({ value: category.id, label: category.name }))

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  function changeType(type) {
    // A categoria escolhida só continua se for do novo tipo
    const keepCategory = categories.some((c) => c.id === values.categoryId && c.type === type)
    setValues((current) => ({
      ...current,
      type,
      categoryId: keepCategory ? current.categoryId : '',
    }))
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
      await mutate(() =>
        isEdit
          ? transactionService.update(transaction.id, input)
          : transactionService.create(input),
      )
      toast.success(isEdit ? 'Transação atualizada.' : 'Transação adicionada.')
      onClose()
    } catch (error) {
      setSaving(false)
      if (error.fields) {
        setErrors(error.fields)
        focusFirstError(form, error.fields)
      } else {
        setFormError('Não foi possível salvar a transação. Tente novamente.')
      }
    }
  }

  const field = (name) => ({ name, error: errors[name] })

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? 'Editar transação' : 'Nova transação'}
      size="sm"
      initialFocusRef={descriptionRef}
    >
      <form className="transaction-form" noValidate onSubmit={handleSubmit}>
        <fieldset className="type-toggle" disabled={isGoalTransaction}>
          <legend className="sr-only">Tipo</legend>
          {TYPES.map(({ value, label }) => (
            <label key={value} className={`type-toggle__option type-toggle__option--${value}`}>
              <input
                type="radio"
                name="type"
                value={value}
                checked={values.type === value}
                onChange={() => changeType(value)}
              />
              {label}
            </label>
          ))}
        </fieldset>

        <Input
          ref={descriptionRef}
          label="Descrição"
          placeholder="Ex.: Supermercado"
          maxLength={120}
          value={values.description}
          onChange={(event) => update('description', event.target.value)}
          {...field('description')}
        />

        <div className="transaction-form__row">
          <MoneyInput
            label="Valor"
            value={values.amount}
            onChange={(amount) => update('amount', amount)}
            {...field('amount')}
          />
          <DateInput
            label="Data"
            value={values.date}
            onChange={(event) => update('date', event.target.value)}
            {...field('date')}
          />
        </div>

        <Select
          label="Categoria"
          placeholder="Escolha a categoria"
          options={categoryOptions}
          value={values.categoryId}
          disabled={isGoalTransaction}
          hint={
            isGoalTransaction ? 'Transação de meta: o tipo e a categoria não mudam.' : undefined
          }
          onChange={(event) => update('categoryId', event.target.value)}
          {...field('categoryId')}
        />

        {formError && (
          <p className="transaction-form__error" role="alert">
            {formError}
          </p>
        )}

        <Button type="submit" fullWidth loading={saving}>
          {isEdit ? 'Salvar alterações' : 'Adicionar'}
        </Button>
        {isEdit && (
          <Button
            variant="ghost"
            fullWidth
            className="transaction-form__delete"
            icon={<Icon name="trash" size={16} />}
            disabled={saving}
            onClick={onDelete}
          >
            Excluir transação
          </Button>
        )}
      </form>
    </Modal>
  )
}
