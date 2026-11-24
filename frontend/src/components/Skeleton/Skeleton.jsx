import './Skeleton.css'

/**
 * Bloco cinza animado que ocupa o lugar do conteúdo enquanto ele carrega.
 * É decorativo: anuncie o carregamento com um <Spinner> ou `aria-busy` no container.
 *
 * @param {object} props
 * @param {'text' | 'rect' | 'circle'} [props.variant='text']
 * @param {string|number} [props.width] Padrão: 100% (texto e retângulo) ou igual à altura (círculo).
 * @param {string|number} [props.height] Padrão: 1em (texto), 80px (retângulo), 40px (círculo).
 * @param {number} [props.lines=1] Para `text`: quantas linhas mostrar (a última fica mais curta).
 */
export default function Skeleton({ variant = 'text', width, height, lines = 1, className = '' }) {
  const size = (value) => (typeof value === 'number' ? `${value}px` : value)

  if (variant === 'text' && lines > 1) {
    return (
      <span className={`skeleton-lines ${className}`.trim()} aria-hidden="true">
        {Array.from({ length: lines }, (_, index) => (
          <span
            key={index}
            className="skeleton skeleton--text"
            style={{ width: index === lines - 1 ? '60%' : size(width), height: size(height) }}
          />
        ))}
      </span>
    )
  }

  const style = { width: size(width), height: size(height) }
  if (variant === 'circle') {
    const diameter = size(width ?? height ?? 40)
    style.width = diameter
    style.height = diameter
  }

  return (
    <span
      className={`skeleton skeleton--${variant} ${className}`.trim()}
      style={style}
      aria-hidden="true"
    />
  )
}
