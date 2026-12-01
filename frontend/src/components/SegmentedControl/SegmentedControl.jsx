import './SegmentedControl.css'

/**
 * Grupo de botões em que só um fica marcado (abas e filtros curtos).
 * Cada botão usa `aria-pressed` para informar qual está ativo.
 *
 * @param {object} props
 * @param {string} props.label Nome do grupo para leitores de tela.
 * @param {{ value: string, label: string }[]} props.options
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 */
export default function SegmentedControl({ label, options, value, onChange, className = '' }) {
  return (
    <div className={`segmented ${className}`.trim()} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="segmented__option"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
