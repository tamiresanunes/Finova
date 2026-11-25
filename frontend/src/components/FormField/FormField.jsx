import { useId } from 'react'
import './FormField.css'

/**
 * Estrutura comum dos campos: label, campo, dica e mensagem de erro.
 * Liga tudo por `id`, `aria-describedby` e `aria-invalid` para os leitores de tela.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.id] Gerado automaticamente se não for passado.
 * @param {string} [props.hint] Texto de ajuda abaixo do campo.
 * @param {string} [props.error] Mensagem de erro; quando existe, o campo fica inválido.
 * @param {boolean} [props.required]
 * @param {boolean} [props.hideLabel] Esconde o label visualmente (continua para leitores de tela).
 * @param {React.ReactNode} [props.labelAction] Link ao lado do label (ex.: "Esqueceu a senha?").
 * @param {(controlProps: object) => React.ReactNode} props.children Recebe as props do campo.
 */
export default function FormField({
  label,
  id,
  hint,
  error,
  required,
  hideLabel,
  labelAction,
  className = '',
  children,
}) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const hintId = hint ? `${fieldId}-hint` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  const controlProps = {
    id: fieldId,
    required,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
  }

  const labelElement = (
    <label htmlFor={fieldId} className={hideLabel ? 'sr-only' : 'field__label'}>
      {label}
      {required && (
        <span className="field__required" aria-hidden="true">
          {' '}
          *
        </span>
      )}
    </label>
  )

  return (
    <div className={`field ${error ? 'field--invalid' : ''} ${className}`.trim()}>
      {labelAction ? (
        <div className="field__label-row">
          {labelElement}
          {labelAction}
        </div>
      ) : (
        labelElement
      )}
      {children(controlProps)}
      {hint && !error && (
        <p id={hintId} className="field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="field__error">
          {error}
        </p>
      )}
    </div>
  )
}
