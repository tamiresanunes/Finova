import { useRef, useState } from 'react'
import Button from '../../components/Button/Button.jsx'
import DateInput from '../../components/DateInput/DateInput.jsx'
import Modal from '../../components/Modal/Modal.jsx'
import MoneyInput from '../../components/MoneyInput/MoneyInput.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { goalService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { today } from '../../utils/date.js'
import { calcBalance } from '../../utils/finance/index.js'
import { formatCurrency } from '../../utils/format.js'
import { focusFirstError } from '../../utils/validation.js'

const SOURCES = {
  APORTE: [
    {
      value: 'TRANSACAO',
      label: 'Tirar do saldo',
      hint: 'Cria uma saída em Metas/Reserva e o saldo diminui.',
    },
    {
      value: 'MANUAL',
      label: 'Já guardado (manual)',
      hint: 'Só registra na meta; o saldo não muda.',
    },
  ],
  RESGATE: [
    {
      value: 'TRANSACAO',
      label: 'Voltar para o saldo',
      hint: 'Cria uma entrada em Metas/Reserva e o saldo aumenta.',
    },
    {
      value: 'MANUAL',
      label: 'Só registrar (manual)',
      hint: 'Só tira da meta; o saldo não muda.',
    },
  ],
}

/**
 * RF28: aporte (guardar dinheiro na meta) ou resgate (tirar dinheiro dela).
 * @param {{ goal: object, kind: 'APORTE' | 'RESGATE', onClose: () => void }} props
 */
export default function ContributionForm({ goal, kind, onClose }) {
  const { mutate, transactions } = useData()
  const toast = useToast()
  const amountRef = useRef(null)
  const isWithdrawal = kind === 'RESGATE'

  const [values, setValues] = useState({ amount: null, date: today(), source: 'TRANSACAO' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  // Aporte do saldo maior que o saldo: só avisa, porque uma despesa comum também pode deixá-lo negativo
  const balanceAfter =
    !isWithdrawal && values.source === 'TRANSACAO' && values.amount > 0
      ? calcBalance(transactions) - values.amount
      : null

  function validate() {
    const found = {}
    if (!(values.amount > 0)) found.amount = 'Informe um valor maior que zero.'
    else if (isWithdrawal && values.amount > goal.accumulated) {
      found.amount = `O resgate não pode passar do acumulado (${formatCurrency(goal.accumulated)}).`
    }
    if (!values.date) found.date = 'Informe a data.'
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const found = validate()
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length > 0) return focusFirstError(form, found)

    setSaving(true)
    try {
      await mutate(() => goalService.addContribution(goal.id, { kind, ...values }))
      const reachedTarget =
        !isWithdrawal &&
        goal.accumulated < goal.targetAmount &&
        goal.accumulated + values.amount >= goal.targetAmount
      // RN28.5: chegou ao valor alvo, a meta está concluída
      if (reachedTarget) toast.success(`Parabéns! Você concluiu a meta "${goal.name}".`)
      else toast.success(isWithdrawal ? 'Resgate registrado.' : 'Aporte registrado.')
      onClose()
    } catch (error) {
      setSaving(false)
      if (error.fields) {
        setErrors(error.fields)
        focusFirstError(form, error.fields)
      } else {
        setFormError('Não foi possível salvar. Tente novamente.')
      }
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isWithdrawal ? 'Resgatar da meta' : 'Adicionar aporte'}
      description={`${goal.name} · acumulado ${formatCurrency(goal.accumulated)} de ${formatCurrency(goal.targetAmount)}`}
      size="sm"
      initialFocusRef={amountRef}
    >
      <form className="goal-form" noValidate onSubmit={handleSubmit}>
        <div className="goal-form__row">
          <MoneyInput
            ref={amountRef}
            name="amount"
            label="Valor"
            value={values.amount}
            error={errors.amount}
            onChange={(amount) => update('amount', amount)}
          />
          <DateInput
            name="date"
            label="Data"
            value={values.date}
            error={errors.date}
            onChange={(event) => update('date', event.target.value)}
          />
        </div>

        <fieldset className="source-options">
          <legend>Origem</legend>
          {SOURCES[kind].map((option) => (
            <label key={option.value} className="source-options__item">
              <input
                type="radio"
                name="source"
                value={option.value}
                checked={values.source === option.value}
                onChange={() => update('source', option.value)}
              />
              <span>
                <strong>{option.label}</strong>
                {option.hint}
              </span>
            </label>
          ))}
        </fieldset>

        {balanceAfter !== null && balanceAfter < 0 && (
          <p className="goal-form__warning" role="status">
            Este aporte deixa seu saldo negativo ({formatCurrency(balanceAfter)}). Você pode
            confirmar mesmo assim.
          </p>
        )}

        {formError && (
          <p className="goal-form__error" role="alert">
            {formError}
          </p>
        )}

        <Button type="submit" fullWidth loading={saving}>
          {isWithdrawal ? 'Resgatar' : 'Adicionar aporte'}
        </Button>
      </form>
    </Modal>
  )
}
