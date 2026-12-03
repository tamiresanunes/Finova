import { useId } from 'react'
import './Switch.css'

/**
 * Linha com um texto e uma chave liga/desliga (role="switch").
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.description]
 * @param {boolean} props.checked
 * @param {(checked: boolean) => void} props.onChange
 * @param {boolean} [props.disabled]
 */
export default function Switch({ label, description, checked, onChange, disabled = false }) {
  const labelId = useId()
  const descriptionId = useId()

  return (
    <div className="switch-row">
      <div className="switch-row__text">
        <span id={labelId} className="switch-row__label">
          {label}
        </span>
        {description && (
          <span id={descriptionId} className="switch-row__description">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        className="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span className="switch__thumb" aria-hidden="true" />
      </button>
    </div>
  )
}
