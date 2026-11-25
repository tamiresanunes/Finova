import FormField from '../FormField/FormField.jsx'
import Icon from '../Icon/Icon.jsx'

/**
 * Campo de texto com label, dica e erro.
 * Aceita todas as props de `<input>` (type, value, onChange, placeholder...).
 *
 * @param {object} props
 * @param {string} [props.icon] Nome do ícone mostrado dentro do campo, à esquerda.
 * @param {React.ReactNode} [props.action] Botão dentro do campo, à direita (ex.: mostrar senha).
 */
export default function Input({
  label,
  id,
  hint,
  error,
  required,
  hideLabel,
  labelAction,
  className,
  icon,
  action,
  ...rest
}) {
  return (
    <FormField {...{ label, id, hint, error, required, hideLabel, labelAction, className }}>
      {(controlProps) => {
        const input = <input type="text" className="field__control" {...controlProps} {...rest} />
        if (!icon && !action) return input

        return (
          <div
            className={`field__wrapper ${icon ? 'field__wrapper--icon' : ''} ${action ? 'field__wrapper--action' : ''}`}
          >
            {icon && <Icon name={icon} size={16} className="field__icon" />}
            {input}
            {action && <span className="field__action">{action}</span>}
          </div>
        )
      }}
    </FormField>
  )
}
