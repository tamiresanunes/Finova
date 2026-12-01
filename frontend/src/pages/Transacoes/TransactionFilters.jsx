import { useEffect, useRef, useState } from 'react'
import Button from '../../components/Button/Button.jsx'
import DateInput from '../../components/DateInput/DateInput.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import Input from '../../components/Input/Input.jsx'
import MoneyInput from '../../components/MoneyInput/MoneyInput.jsx'
import Select from '../../components/Select/Select.jsx'
import { PERIODS, periodOf } from '../../utils/period.js'
import { hasActiveFilters, isAmountRangeValid } from './filterTransactions.js'

const SEARCH_DELAY_MS = 300

const PERIOD_OPTIONS = [
  { value: '', label: 'Todo o período' },
  ...PERIODS.map(({ value, label }) => ({ value, label })),
  { value: 'personalizado', label: 'Personalizado' },
]

const TYPE_OPTIONS = [
  { value: '', label: 'Todos os tipos' },
  { value: 'ENTRADA', label: 'Receitas' },
  { value: 'SAIDA', label: 'Despesas' },
]

const CATEGORY_GROUPS = [
  { type: 'ENTRADA', label: 'Receitas' },
  { type: 'SAIDA', label: 'Despesas' },
  { type: null, label: 'Metas' },
]

/**
 * Busca com espera de 300 ms depois da última tecla (RN12.1).
 * Acompanha o valor da URL quando ele muda por fora (ex.: "Limpar filtros").
 */
function SearchField({ value, onSearch }) {
  const [text, setText] = useState(value)
  const [lastValue, setLastValue] = useState(value)
  // Último texto enviado: quando a URL chega com ele, não sobrescreve o que foi digitado depois
  const [sentValue, setSentValue] = useState(value)
  const timer = useRef(null)

  if (value !== lastValue) {
    setLastValue(value)
    if (value !== sentValue) setText(value)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <Input
      label="Buscar transação"
      hideLabel
      type="search"
      icon="search"
      placeholder="Buscar transação..."
      value={text}
      onChange={(event) => {
        const value = event.target.value
        setText(value)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => {
          setSentValue(value)
          onSearch(value)
        }, SEARCH_DELAY_MS)
      }}
    />
  )
}

/** Lista de categorias com caixas de seleção, aberta por um botão. */
function CategoryPicker({ categories, selected, onChange }) {
  const ref = useRef(null)

  // Fecha ao clicar fora
  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (ref.current?.open && !ref.current.contains(event.target)) ref.current.open = false
    }
    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  const label =
    selected.length === 0
      ? 'Todas as categorias'
      : selected.length === 1
        ? (categories.find((c) => c.id === selected[0])?.name ?? '1 categoria')
        : `${selected.length} categorias`

  function toggle(id) {
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id])
  }

  // Esc fecha a lista e devolve o foco ao botão
  function closeOnEscape(event) {
    if (event.key !== 'Escape' || !ref.current.open) return
    ref.current.open = false
    ref.current.querySelector('summary').focus()
  }

  return (
    <div className="field">
      <span className="field__label" aria-hidden="true">
        Categorias
      </span>
      <details ref={ref} className="category-picker" onKeyDown={closeOnEscape}>
        <summary className="field__control category-picker__summary">
          <span className="sr-only">Categorias: </span>
          {label}
          <Icon name="chevronDown" size={16} />
        </summary>
        <div className="category-picker__panel">
          {CATEGORY_GROUPS.map(({ type, label: groupLabel }) => {
            const items = categories.filter((c) => c.type === type)
            if (items.length === 0) return null
            return (
              <fieldset key={groupLabel} className="category-picker__group">
                <legend>{groupLabel}</legend>
                {items.map((category) => (
                  <label key={category.id} className="category-picker__option">
                    <input
                      type="checkbox"
                      checked={selected.includes(category.id)}
                      onChange={() => toggle(category.id)}
                    />
                    <span
                      className="transactions__category-dot"
                      style={{ backgroundColor: category.color }}
                      aria-hidden="true"
                    />
                    {category.name}
                  </label>
                ))}
              </fieldset>
            )
          })}
        </div>
      </details>
    </div>
  )
}

/**
 * Barra de filtros da tela de Transações (RF11 e RF12).
 * @param {{
 *   filters: object, categories: object[], today: string,
 *   onChange: (changes: object) => void, onClear: () => void,
 * }} props
 */
export default function TransactionFilters({ filters, categories, today, onChange, onClear }) {
  const [customPeriod, setCustomPeriod] = useState(false)
  const period = periodOf(filters.from, filters.to, today) || (customPeriod ? 'personalizado' : '')
  const amountError = isAmountRangeValid(filters)
    ? undefined
    : 'O valor máximo precisa ser maior que o mínimo.'

  function changePeriod(value) {
    setCustomPeriod(value === 'personalizado')
    if (value === 'personalizado') return
    const preset = PERIODS.find((p) => p.value === value)
    onChange(preset ? preset.range(today) : { from: '', to: '' })
  }

  return (
    <section className="transaction-filters" aria-label="Filtros">
      <div className="transaction-filters__search">
        <SearchField value={filters.q} onSearch={(q) => onChange({ q })} />
      </div>

      <Select
        label="Período"
        options={PERIOD_OPTIONS}
        value={period}
        onChange={(event) => changePeriod(event.target.value)}
      />
      {period === 'personalizado' && (
        <>
          <DateInput
            label="De"
            value={filters.from}
            max={filters.to || undefined}
            onChange={(event) => onChange({ from: event.target.value })}
          />
          <DateInput
            label="Até"
            value={filters.to}
            min={filters.from || undefined}
            onChange={(event) => onChange({ to: event.target.value })}
          />
        </>
      )}

      <CategoryPicker
        categories={categories}
        selected={filters.categoryIds}
        onChange={(categoryIds) => onChange({ categoryIds })}
      />
      <Select
        label="Tipo"
        options={TYPE_OPTIONS}
        value={filters.type}
        onChange={(event) => onChange({ type: event.target.value })}
      />
      <MoneyInput label="Valor mínimo" value={filters.min} onChange={(min) => onChange({ min })} />
      <MoneyInput
        label="Valor máximo"
        value={filters.max}
        error={amountError}
        onChange={(max) => onChange({ max })}
      />

      {hasActiveFilters(filters) && (
        <div className="transaction-filters__clear">
          <Button variant="ghost" icon={<Icon name="close" size={16} />} onClick={onClear}>
            Limpar filtros
          </Button>
        </div>
      )}
    </section>
  )
}
