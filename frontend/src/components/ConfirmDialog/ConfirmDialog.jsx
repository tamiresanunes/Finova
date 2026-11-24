import { useRef } from 'react'
import Button from '../Button/Button.jsx'
import Modal from '../Modal/Modal.jsx'

/**
 * Pede confirmação antes de uma ação (ex.: excluir uma transação — RN22.1).
 * O foco começa em "Cancelar", para um Enter acidental não confirmar a ação.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.message]
 * @param {string} [props.confirmLabel='Confirmar']
 * @param {string} [props.cancelLabel='Cancelar']
 * @param {'primary' | 'danger'} [props.tone='primary'] Use `danger` para exclusões.
 * @param {boolean} [props.loading] Mostra "carregando" no botão de confirmar.
 * @param {() => void} props.onConfirm
 * @param {() => void} props.onCancel
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'primary',
  loading = false,
  onConfirm,
  onCancel,
  children,
}) {
  const cancelRef = useRef(null)

  function handleClose() {
    if (!loading) onCancel?.()
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      description={message}
      size="sm"
      role="alertdialog"
      closeOnOverlayClick={!loading}
      initialFocusRef={cancelRef}
      footer={
        <>
          <Button ref={cancelRef} variant="secondary" onClick={handleClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  )
}
