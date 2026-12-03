import { useRef, useState } from 'react'
import Button from '../../components/Button/Button.jsx'
import DateInput from '../../components/DateInput/DateInput.jsx'
import Input from '../../components/Input/Input.jsx'
import Modal from '../../components/Modal/Modal.jsx'
import MoneyInput from '../../components/MoneyInput/MoneyInput.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { goalService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { today } from '../../utils/date.js'
import { focusFirstError } from '../../utils/validation.js'

/**
 * RN14.1 e RN14.2: nome, valor alvo > 0 e prazo; ao criar, o prazo não pode estar no passado
 * e o valor já guardado não pode passar do alvo (a meta nasceria concluída).
 */
function validate({ name, targetAmount, initialAmount, deadline }, isNew) {
  const errors = {}
  if (!name.trim()) errors.name = 'Informe o nome da meta.'
  if (!(targetAmount > 0)) errors.targetAmount = 'Informe um valor maior que zero.'
  else if (isNew && initialAmount > targetAmount)
    errors.initialAmount = 'O valor já guardado não pode passar do valor alvo.'
  if (!deadline) errors.deadline = 'Informe o prazo.'
  else if (isNew && deadline < today()) errors.deadline = 'O prazo não pode estar no passado.'
  return errors
}

/**
 * Modal para criar (RF14) ou editar uma meta. Ao criar, o valor já guardado vira um aporte manual.
 * @param {{ goal: object | null, onClose: () => void }} props `goal` null = nova meta
 */
export default function GoalForm({ goal, onClose }) {
  const { mutate } = useData()
  const toast = useToast()
  const nameRef = useRef(null)
  const isNew = !goal

  const [values, setValues] = useState(() => ({
    name: goal?.name ?? '',
    targetAmount: goal?.targetAmount ?? null,
    initialAmount: null,
    deadline: goal?.deadline ?? '',
  }))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const found = validate(values, isNew)
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length > 0) return focusFirstError(form, found)

    setSaving(true)
    try {
      const input = { ...values, name: values.name.trim() }
      await mutate(() =>
        isNew
          ? goalService.create({ ...input, initialAmount: values.initialAmount ?? 0 })
          : goalService.update(goal.id, input),
      )
      toast.success(isNew ? 'Meta criada.' : 'Meta atualizada.')
      onClose()
    } catch (error) {
      setSaving(false)
      if (error.fields) {
        setErrors(error.fields)
        focusFirstError(form, error.fields)
      } else {
        setFormError('Não foi possível salvar a meta. Tente novamente.')
      }
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'Nova meta' : 'Editar meta'}
      size="sm"
      initialFocusRef={nameRef}
    >
      <form className="goal-form" noValidate onSubmit={handleSubmit}>
        <Input
          ref={nameRef}
          name="name"
          label="Nome da meta"
          placeholder="Ex.: Viagem para o Japão"
          maxLength={80}
          value={values.name}
          error={errors.name}
          onChange={(event) => update('name', event.target.value)}
        />
        <div className="goal-form__row">
          <MoneyInput
            name="targetAmount"
            label="Valor alvo"
            value={values.targetAmount}
            error={errors.targetAmount}
            onChange={(amount) => update('targetAmount', amount)}
          />
          {isNew && (
            <MoneyInput
              name="initialAmount"
              label="Já guardado"
              hint="Opcional"
              value={values.initialAmount}
              error={errors.initialAmount}
              onChange={(amount) => update('initialAmount', amount)}
            />
          )}
        </div>
        <DateInput
          name="deadline"
          label="Prazo"
          min={isNew ? today() : undefined}
          value={values.deadline}
          error={errors.deadline}
          onChange={(event) => update('deadline', event.target.value)}
        />

        {formError && (
          <p className="goal-form__error" role="alert">
            {formError}
          </p>
        )}

        <Button type="submit" fullWidth loading={saving}>
          {isNew ? 'Criar meta' : 'Salvar alterações'}
        </Button>
      </form>
    </Modal>
  )
}
