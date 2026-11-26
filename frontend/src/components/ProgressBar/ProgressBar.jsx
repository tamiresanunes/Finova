import { formatPercent } from '../../utils/format.js'
import './ProgressBar.css'

/**
 * Barra de progresso com percentual (metas, orçamento).
 * Aceita valores acima de 100%: a barra fica cheia, uma marca mostra onde estava o limite
 * e o texto mostra o valor real.
 *
 * @param {object} props
 * @param {number} props.value Valor atual (ex.: valor acumulado).
 * @param {number} [props.max=100] Valor total (ex.: valor alvo da meta).
 * @param {string} props.label Descrição para leitores de tela (e visível com `showLabel`).
 * @param {boolean} [props.showLabel=false] Mostra o label acima da barra.
 * @param {boolean} [props.showValue=true] Mostra o percentual ao lado.
 * @param {'primary' | 'success' | 'warning' | 'danger'} [props.tone]
 *   Padrão: primária, ou perigo quando passa de 100%.
 */
export default function ProgressBar({
  value,
  max = 100,
  label,
  showLabel = false,
  showValue = true,
  tone,
  className = '',
}) {
  const percent = max > 0 ? (Math.max(value, 0) / max) * 100 : 0
  const rounded = Math.round(percent)
  const resolvedTone = tone || (percent > 100 ? 'danger' : 'primary')

  return (
    <div className={`progress progress--${resolvedTone} ${className}`.trim()}>
      {showLabel && <span className="progress__label">{label}</span>}
      <div className="progress__row">
        <div
          className="progress__track"
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={Math.max(100, rounded)}
          aria-valuenow={rounded}
          aria-valuetext={formatPercent(percent)}
        >
          <div className="progress__fill" style={{ width: `${Math.min(percent, 100)}%` }} />
          {percent > 100 && (
            <span className="progress__limit" style={{ left: `${(100 / percent) * 100}%` }} />
          )}
        </div>
        {showValue && (
          <span className="progress__value" aria-hidden="true">
            {formatPercent(percent)}
          </span>
        )}
      </div>
    </div>
  )
}
