import './TypeToggle.css'

/**
 * Escolha entre dois tipos como botões lado a lado (ex.: Despesa/Receita, A pagar/A receber).
 * Por baixo são radios: funcionam com Tab e setas e são lidos pelos leitores de tela.
 *
 * @param {object} props
 * @param {string} props.legend Nome do grupo (só para leitores de tela).
 * @param {string} props.name Atributo `name` dos radios.
 * @param {{ value: string, label: string, tone: 'danger' | 'success' }[]} props.options
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {boolean} [props.disabled]
 */
export default function TypeToggle({ legend, name, options, value, onChange, disabled = false }) {
  return (
    <fieldset className="type-toggle" disabled={disabled}>
      <legend className="sr-only">{legend}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={`type-toggle__option type-toggle__option--${option.tone}`}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  )
}
