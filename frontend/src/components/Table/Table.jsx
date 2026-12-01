import { useState } from 'react'
import Icon from '../Icon/Icon.jsx'
import './Table.css'

/**
 * @typedef {object} TableColumn
 * @property {string} key Campo da linha (ou nome da coluna, quando usa `render`).
 * @property {React.ReactNode} header Texto do cabeçalho.
 * @property {(row: object) => React.ReactNode} [render] Conteúdo personalizado da célula.
 * @property {boolean} [sortable] Permite ordenar clicando no cabeçalho.
 * @property {(row: object) => string|number} [sortValue] Valor usado na ordenação (padrão: row[key]).
 * @property {'asc' | 'desc'} [defaultDirection='asc'] Direção do primeiro clique.
 * @property {'left' | 'right' | 'center'} [align='left']
 * @property {string} [width] Largura CSS da coluna.
 * @property {string} [label] Nome da coluna na versão em cards (celular). Padrão: `header`, se for texto.
 */

/**
 * Próxima ordenação ao clicar no cabeçalho `key`:
 * coluna nova → direção padrão da coluna; mesma coluna → inverte.
 */
function nextSort(current, column) {
  if (current?.key === column.key) {
    return { key: column.key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
  }
  return { key: column.key, direction: column.defaultDirection || 'asc' }
}

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true })

function compare(a, b) {
  if (a === b) return 0
  if (a === null || a === undefined) return 1
  if (b === null || b === undefined) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return collator.compare(String(a), String(b))
}

function sortRows(rows, columns, sort) {
  if (!sort) return rows
  const column = columns.find((c) => c.key === sort.key)
  if (!column) return rows
  const getValue = column.sortValue || ((row) => row[column.key])
  const factor = sort.direction === 'desc' ? -1 : 1
  return [...rows].sort((a, b) => compare(getValue(a), getValue(b)) * factor)
}

const ARIA_SORT = { asc: 'ascending', desc: 'descending' }

/**
 * Tabela com cabeçalho ordenável.
 *
 * Funciona de dois jeitos:
 * - Controlada: passe `sort` e `onSortChange` e ordene os dados você mesmo (ex.: no servidor).
 * - Automática: não passe `onSortChange`; a tabela ordena os dados sozinha (use `defaultSort`).
 *
 * @param {object} props
 * @param {TableColumn[]} props.columns
 * @param {object[]} props.data
 * @param {string | ((row: object) => string)} [props.rowKey='id']
 * @param {{ key: string, direction: 'asc' | 'desc' } | null} [props.sort]
 * @param {(sort: { key: string, direction: 'asc' | 'desc' }) => void} [props.onSortChange]
 * @param {{ key: string, direction: 'asc' | 'desc' }} [props.defaultSort]
 * @param {string} props.caption Descrição da tabela para leitores de tela.
 * @param {React.ReactNode} [props.empty] Conteúdo quando não há linhas.
 */
export default function Table({
  columns,
  data,
  rowKey = 'id',
  sort: controlledSort,
  onSortChange,
  defaultSort = null,
  caption,
  empty = 'Nenhum registro encontrado.',
  className = '',
}) {
  const [internalSort, setInternalSort] = useState(defaultSort)
  const isControlled = onSortChange !== undefined
  const sort = isControlled ? controlledSort : internalSort
  const rows = isControlled ? data : sortRows(data, columns, internalSort)
  const getKey = typeof rowKey === 'function' ? rowKey : (row) => row[rowKey]

  function handleSort(column) {
    const next = nextSort(sort, column)
    if (isControlled) onSortChange(next)
    else setInternalSort(next)
  }

  return (
    <div className={`table-wrapper ${className}`.trim()}>
      <table className="table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => {
              const isSorted = sort?.key === column.key
              return (
                <th
                  key={column.key}
                  scope="col"
                  className={`table__th table__cell--${column.align || 'left'}`}
                  style={column.width ? { width: column.width } : undefined}
                  aria-sort={
                    column.sortable ? (isSorted ? ARIA_SORT[sort.direction] : 'none') : undefined
                  }
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      className={`table__sort ${isSorted ? 'table__sort--active' : ''}`}
                      onClick={() => handleSort(column)}
                    >
                      {column.header}
                      <Icon
                        size={14}
                        name={
                          isSorted
                            ? sort.direction === 'asc'
                              ? 'chevronUp'
                              : 'chevronDown'
                            : 'sort'
                        }
                      />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="table__empty" colSpan={columns.length}>
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={getKey(row)} className="table__row">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`table__td table__cell--${column.align || 'left'}`}
                    data-label={
                      column.label ?? (typeof column.header === 'string' ? column.header : '')
                    }
                  >
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
