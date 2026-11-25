import './PageHeader.css'

/**
 * Topo de cada página: título, subtítulo e ações à direita.
 *
 * @param {object} props
 * @param {React.ReactNode} props.title Vira o <h1> da página.
 * @param {React.ReactNode} [props.subtitle]
 * @param {React.ReactNode} [props.actions] Botões, busca, etc.
 */
export default function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="page-header">
      <div className="page-header__text">
        <h1 className="page-header__title">{title}</h1>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  )
}
