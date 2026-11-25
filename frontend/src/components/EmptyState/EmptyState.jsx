import Icon from '../Icon/Icon.jsx'
import './EmptyState.css'

/**
 * Mensagem para listas e blocos sem dados, com um convite à ação.
 *
 * @param {object} props
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.action] Normalmente um <Button>.
 * @param {string} [props.icon='inbox'] Nome de um ícone de <Icon>.
 * @param {boolean} [props.compact] Versão menor, para dentro de cards.
 */
export default function EmptyState({
  title,
  description,
  action,
  icon = 'inbox',
  compact = false,
}) {
  return (
    <div className={`empty-state ${compact ? 'empty-state--compact' : ''}`.trim()}>
      <span className="empty-state__icon">
        <Icon name={icon} size={compact ? 24 : 32} />
      </span>
      <p className="empty-state__title">{title}</p>
      {description && <p className="empty-state__description">{description}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  )
}
