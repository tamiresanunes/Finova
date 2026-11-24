import './Badge.css'

/**
 * Etiqueta de status (ex.: "Em dia", "Atrasada", "Vencida", "Estourado").
 *
 * @param {object} props
 * @param {'neutral' | 'primary' | 'success' | 'danger' | 'warning' | 'info'} [props.tone='neutral']
 * @param {React.ReactNode} [props.icon]
 */
export default function Badge({ tone = 'neutral', icon, className = '', children, ...rest }) {
  return (
    <span className={`badge badge--${tone} ${className}`.trim()} {...rest}>
      {icon}
      {children}
    </span>
  )
}
