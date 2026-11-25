import Button from '../Button/Button.jsx'
import Icon from '../Icon/Icon.jsx'
import './Pagination.css'

/**
 * Navegação entre páginas de uma lista, com o total de registros.
 *
 * @param {object} props
 * @param {number} props.page Página atual, começando em 1.
 * @param {number} props.pageSize Itens por página.
 * @param {number} props.total Total de registros.
 * @param {(page: number) => void} props.onPageChange
 * @param {[string, string]} [props.itemLabel=['registro', 'registros']] Singular e plural.
 */
export default function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  itemLabel = ['registro', 'registros'],
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, total)

  return (
    <nav className="pagination" aria-label="Paginação">
      <p className="pagination__summary">
        {first}–{last} de {total} {total === 1 ? itemLabel[0] : itemLabel[1]}
      </p>
      {pageCount > 1 && (
        <div className="pagination__controls">
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon name="chevronLeft" size={16} />}
            aria-label="Página anterior"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          />
          <span className="pagination__page" aria-current="page">
            Página {page} de {pageCount}
          </span>
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon name="chevronRight" size={16} />}
            aria-label="Próxima página"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          />
        </div>
      )}
    </nav>
  )
}
