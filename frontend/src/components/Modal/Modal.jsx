import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import Button from '../Button/Button.jsx'
import Icon from '../Icon/Icon.jsx'
import './Modal.css'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

// Pilha de modais abertos: só o do topo responde ao Esc e prende o foco
const openModals = []
let savedBodyOverflow = ''

function getFocusable(container) {
  return [...container.querySelectorAll(FOCUSABLE)].filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true',
  )
}

/**
 * Janela sobreposta à página.
 * - Fecha com Esc, com o botão "Fechar" e (por padrão) clicando fora.
 * - Mantém o foco dentro da janela enquanto está aberta e devolve o foco ao sair.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.description] Texto curto abaixo do título.
 * @param {React.ReactNode} [props.footer] Botões de ação no rodapé.
 * @param {'sm' | 'md' | 'lg'} [props.size='md']
 * @param {boolean} [props.closeOnOverlayClick=true]
 * @param {React.RefObject<HTMLElement>} [props.initialFocusRef] Elemento que recebe o foco ao abrir.
 * @param {'dialog' | 'alertdialog'} [props.role='dialog']
 */
export default function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  size = 'md',
  closeOnOverlayClick = true,
  initialFocusRef,
  role = 'dialog',
  children,
}) {
  const id = useId()
  const titleId = `${id}-title`
  const descriptionId = description ? `${id}-description` : undefined
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return undefined

    const dialog = dialogRef.current
    const previouslyFocused = document.activeElement

    if (openModals.length === 0) {
      savedBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    openModals.push(id)

    const target = initialFocusRef?.current || getFocusable(dialog)[0] || dialog
    target.focus()

    function handleKeyDown(event) {
      if (openModals[openModals.length - 1] !== id) return

      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current?.()
        return
      }

      if (event.key === 'Tab') {
        const focusable = getFocusable(dialog)
        if (focusable.length === 0) {
          event.preventDefault()
          dialog.focus()
          return
        }
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement
        if (event.shiftKey && (active === first || !dialog.contains(active))) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      openModals.splice(openModals.indexOf(id), 1)
      if (openModals.length === 0) document.body.style.overflow = savedBodyOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [open, id, initialFocusRef])

  if (!open) return null

  function handleOverlayMouseDown(event) {
    if (closeOnOverlayClick && event.target === event.currentTarget) onClose?.()
  }

  return createPortal(
    <div className="modal-overlay" onMouseDown={handleOverlayMouseDown}>
      <div
        ref={dialogRef}
        className={`modal modal--${size}`}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
      >
        <header className="modal__header">
          <div className="modal__heading">
            <h2 id={titleId} className="modal__title">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="modal__description">
                {description}
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="modal__close"
            aria-label="Fechar"
            icon={<Icon name="close" size={18} />}
            onClick={onClose}
          />
        </header>
        {children && <div className="modal__body">{children}</div>}
        {footer && <footer className="modal__footer">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
