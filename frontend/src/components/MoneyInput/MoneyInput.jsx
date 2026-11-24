import { formatCurrency, parseMoneyInput } from '../../utils/format.js'
import FormField from '../FormField/FormField.jsx'

/**
 * Campo de valor em reais. Mostra "R$ 1.234,56" enquanto o usuário digita e
 * devolve um número em `onChange` (ou `null` quando está vazio).
 *
 * @param {object} props
 * @param {number|null} props.value
 * @param {(value: number|null) => void} props.onChange
 */
export default function MoneyInput({
  label,
  id,
  hint,
  error,
  required,
  hideLabel,
  className,
  value,
  onChange,
  placeholder = 'R$ 0,00',
  ...rest
}) {
  const display = value === null || value === undefined || value === 0 ? '' : formatCurrency(value)

  return (
    <FormField {...{ label, id, hint, error, required, hideLabel, className }}>
      {(controlProps) => (
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          className="field__control field__control--money"
          placeholder={placeholder}
          value={display}
          onChange={(event) => onChange?.(parseMoneyInput(event.target.value))}
          {...controlProps}
          {...rest}
        />
      )}
    </FormField>
  )
}
