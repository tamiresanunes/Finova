import { useEffect, useId, useRef, useState } from 'react'
import Button from '../../components/Button/Button.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import { useToast } from '../../components/Toast/useToast.js'

const FORMATS = [
  { value: 'pdf', label: 'PDF', description: 'Relatório formatado para imprimir ou enviar' },
  { value: 'csv', label: 'CSV', description: 'Planilha para abrir no Excel' },
]

/**
 * Botão "Exportar" com as opções PDF e CSV (RF20).
 * @param {{ onExport: (format: 'pdf' | 'csv') => Promise<void> | void, disabled?: boolean }} props
 */
export default function ExportMenu({ onExport, disabled = false }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const menuId = useId()
  const rootRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    function onMouseDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onMouseDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onMouseDown)
    }
  }, [open])

  async function choose(format) {
    setOpen(false)
    setBusy(true)
    try {
      await onExport(format)
      toast.success(`Relatório exportado em ${format.toUpperCase()}.`)
    } catch {
      toast.error('Não foi possível exportar o relatório. Tente novamente.')
    } finally {
      setBusy(false)
      buttonRef.current?.focus()
    }
  }

  return (
    <div className="export-menu" ref={rootRef}>
      <Button
        ref={buttonRef}
        variant="secondary"
        icon={<Icon name="download" size={16} />}
        loading={busy}
        disabled={disabled}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        Exportar
      </Button>
      {open && (
        <ul id={menuId} className="export-menu__list" aria-label="Formato do arquivo">
          {FORMATS.map((format) => (
            <li key={format.value}>
              <button
                type="button"
                className="export-menu__option"
                onClick={() => choose(format.value)}
              >
                <strong>{format.label}</strong>
                <span>{format.description}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
