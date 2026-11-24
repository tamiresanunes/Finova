import { useId } from 'react'
import './Card.css'

/**
 * Bloco com fundo branco quente, borda e sombra suave.
 *
 * @param {object} props
 * @param {React.ReactNode} [props.title] Título opcional no topo.
 * @param {React.ReactNode} [props.actions] Ações à direita do título (botões, links).
 * @param {'h2' | 'h3' | 'h4'} [props.titleAs='h3'] Nível do título, conforme a hierarquia da página.
 * @param {'section' | 'article' | 'div'} [props.as='section']
 * @param {'none' | 'md' | 'lg'} [props.padding='md']
 */
export default function Card({
  title,
  actions,
  titleAs: Title = 'h3',
  as: Tag = 'section',
  padding = 'md',
  className = '',
  children,
  ...rest
}) {
  const titleId = useId()
  const hasHeader = title || actions

  return (
    <Tag
      className={`card card--padding-${padding} ${className}`.trim()}
      aria-labelledby={title && Tag !== 'div' ? titleId : undefined}
      {...rest}
    >
      {hasHeader && (
        <header className="card__header">
          {title && (
            <Title id={titleId} className="card__title text-card-title">
              {title}
            </Title>
          )}
          {actions && <div className="card__actions">{actions}</div>}
        </header>
      )}
      {children}
    </Tag>
  )
}
