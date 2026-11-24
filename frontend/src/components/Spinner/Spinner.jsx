import './Spinner.css'

/**
 * Indicador de carregamento.
 * @param {{ size?: 'sm' | 'md' | 'lg', label?: string }} props
 *   `label` é lido por leitores de tela. Passe `label=""` quando o spinner for só decorativo.
 */
export default function Spinner({ size = 'md', label = 'Carregando' }) {
  return (
    <span
      className={`spinner spinner--${size}`}
      role={label ? 'status' : undefined}
      aria-hidden={label ? undefined : true}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
        <circle className="spinner__track" cx="12" cy="12" r="9" strokeWidth="3" />
        <path
          className="spinner__arc"
          d="M21 12a9 9 0 0 0-9-9"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      {label && <span className="sr-only">{label}</span>}
    </span>
  )
}
