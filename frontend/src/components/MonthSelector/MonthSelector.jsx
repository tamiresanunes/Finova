import { addMonths, formatMonth } from '../../utils/date.js'
import Button from '../Button/Button.jsx'
import Icon from '../Icon/Icon.jsx'
import './MonthSelector.css'

const shift = (month, delta) => addMonths(`${month}-01`, delta).slice(0, 7)

/**
 * Seletor de mês com setas para o anterior e o próximo.
 * @param {{ value: string, onChange: (month: string) => void }} props `value` em "AAAA-MM"
 */
export default function MonthSelector({ value, onChange }) {
  return (
    <div className="month-selector" role="group" aria-label="Mês">
      <Button
        variant="ghost"
        size="sm"
        icon={<Icon name="chevronLeft" size={16} />}
        aria-label="Mês anterior"
        onClick={() => onChange(shift(value, -1))}
      />
      <span className="month-selector__label" aria-live="polite">
        {formatMonth(value)}
      </span>
      <Button
        variant="ghost"
        size="sm"
        icon={<Icon name="chevronRight" size={16} />}
        aria-label="Próximo mês"
        onClick={() => onChange(shift(value, 1))}
      />
    </div>
  )
}
