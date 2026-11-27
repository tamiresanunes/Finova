import { useRef, useState } from 'react'
import Button from '../../components/Button/Button.jsx'
import DateInput from '../../components/DateInput/DateInput.jsx'
import Modal from '../../components/Modal/Modal.jsx'
import MoneyInput from '../../components/MoneyInput/MoneyInput.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { billService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { today } from '../../utils/date.js'
import { formatDate } from '../../utils/format.js'
import { focusFirstError } from '../../utils/validation.js'

/**
 * RF26: marca a conta como paga (cria uma Saída) ou recebida (cria uma Entrada).
 * Se a conta for recorrente, a do mês seguinte é criada (RN25.3).
 * @param {{ bill: object, onClose: () => void }} props
 */
export default function PayBillDialog({ bill, onClose }) {
  const { mutate } = useData()
  const toast = useToast()
  const dateRef = useRef(null)
  const toPay = bill.type === 'PAGAR'

  const [values, setValues] = useState({ paidAt: today(), amount: bill.amount })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const found = {}
    if (!values.paidAt) found.paidAt = `Informe a data do ${toPay ? 'pagamento' : 'recebimento'}.`
    if (!(values.amount > 0)) found.amount = 'Informe um valor maior que zero.'
    setErrors(found)
    if (Object.keys(found).length > 0) return focusFirstError(form, found)

    setSaving(true)
    try {
      const { nextBill } = await mutate(() => billService.pay(bill.id, values))
      toast.success(
        nextBill
          ? `Conta ${toPay ? 'paga' : 'recebida'}. A do próximo mês vence em ${formatDate(nextBill.dueDate)}.`
          : `Conta ${toPay ? 'paga' : 'recebida'}.`,
      )
      onClose()
    } catch (error) {
      setSaving(false)
      if (error.fields) setErrors(error.fields)
      else toast.error('Não foi possível registrar o pagamento. Tente novamente.')
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={toPay ? 'Marcar como paga' : 'Marcar como recebida'}
      description={`${bill.description} · vence em ${formatDate(bill.dueDate)}`}
      size="sm"
      initialFocusRef={dateRef}
    >
      <form className="bill-form" noValidate onSubmit={handleSubmit}>
        <div className="bill-form__row">
          <DateInput
            ref={dateRef}
            name="paidAt"
            label={toPay ? 'Data do pagamento' : 'Data do recebimento'}
            value={values.paidAt}
            error={errors.paidAt}
            onChange={(event) => update('paidAt', event.target.value)}
          />
          <MoneyInput
            name="amount"
            label={toPay ? 'Valor pago' : 'Valor recebido'}
            value={values.amount}
            error={errors.amount}
            onChange={(amount) => update('amount', amount)}
          />
        </div>
        <p className="bill-form__note">
          {toPay
            ? 'Uma saída com este valor será lançada nas suas transações.'
            : 'Uma entrada com este valor será lançada nas suas transações.'}
          {bill.recurring && ' Como a conta se repete, a do próximo mês será criada.'}
        </p>
        <div className="bill-form__actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            Confirmar
          </Button>
        </div>
      </form>
    </Modal>
  )
}
