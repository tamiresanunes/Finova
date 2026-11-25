import Spinner from '../Spinner/Spinner.jsx'
import './Button.css'

/**
 * Botão padrão do Finova.
 *
 * @param {object} props
 * @param {'primary' | 'secondary' | 'ghost' | 'danger'} [props.variant='primary']
 * @param {'sm' | 'md'} [props.size='md']
 * @param {boolean} [props.loading] Mostra um spinner e bloqueia novos cliques.
 * @param {boolean} [props.fullWidth]
 * @param {React.ReactNode} [props.icon] Ícone antes do texto.
 *   Botões só com ícone precisam de `aria-label`.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
  children,
  className = '',
  ...rest
}) {
  const classes = [
    'button',
    `button--${variant}`,
    `button--${size}`,
    fullWidth && 'button--full',
    !children && 'button--icon-only',
    loading && 'button--loading',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size="sm" label="" /> : icon}
      {children && <span className="button__label">{children}</span>}
    </button>
  )
}
