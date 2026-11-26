import Icon from '../Icon/Icon.jsx'
import './StatCard.css'

/**
 * Card de número em destaque, com rótulo e ícone (resumos do Dashboard, Metas etc.).
 *
 * @param {object} props
 * @param {string} props.label Vira o título (h2) do card.
 * @param {string} props.icon Nome de um ícone de <Icon>.
 * @param {'primary' | 'success' | 'danger' | 'warning'} [props.tone='primary'] Cor do ícone.
 * @param {React.ReactNode} props.children Valor e observações.
 */
export default function StatCard({ label, icon, tone = 'primary', children }) {
  return (
    <article className="stat-card">
      <header className="stat-card__header">
        <h2 className="stat-card__label">{label}</h2>
        <span className={`stat-card__icon stat-card__icon--${tone}`} aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
      </header>
      {children}
    </article>
  )
}
