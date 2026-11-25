import FormField from '../FormField/FormField.jsx'

/**
 * Lista de opções com label, dica e erro.
 *
 * @param {object} props
 * @param {{ value: string, label: string, disabled?: boolean }[]} props.options
 * @param {string} [props.placeholder] Primeira opção vazia, que não pode ser escolhida de novo.
 */
export default function Select({
  label,
  id,
  hint,
  error,
  required,
  hideLabel,
  className,
  options = [],
  placeholder,
  ...rest
}) {
  return (
    <FormField {...{ label, id, hint, error, required, hideLabel, className }}>
      {(controlProps) => (
        <select className="field__control" {...controlProps} {...rest}>
          {placeholder !== undefined && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  )
}
