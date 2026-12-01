import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../Icon/Icon.jsx'
import { ToastContext } from './ToastContext.js'
import './Toast.css'

const ICONS = {
  success: 'checkCircle',
  error: 'alertCircle',
  warning: 'alertTriangle',
  info: 'info',
}

// Erros ficam mais tempo na tela, para dar tempo de ler
const DEFAULT_DURATION = { success: 4000, info: 4000, warning: 6000, error: 6000 }
const MAX_VISIBLE = 4

let nextId = 0

function ToastItem({ toast, onDismiss }) {
  const { id, type, title, message, duration } = toast

  useEffect(() => {
    if (duration === Infinity) return undefined
    const timer = setTimeout(() => onDismiss(id), duration)
    return () => clearTimeout(timer)
  }, [id, duration, onDismiss])

  return (
    <div className={`toast toast--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon name={ICONS[type]} size={20} className="toast__icon" />
      <div className="toast__content">
        {title && <p className="toast__title">{title}</p>}
        <p className="toast__message">{message}</p>
      </div>
      <button
        type="button"
        className="toast__close"
        aria-label="Fechar mensagem"
        onClick={() => onDismiss(id)}
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}

/** Envolve a aplicação para permitir `useToast()` em qualquer componente. */
export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  const show = useCallback(({ type = 'info', message, title, duration } = {}) => {
    nextId += 1
    const id = `toast-${nextId}`
    const toast = { id, type, message, title, duration: duration ?? DEFAULT_DURATION[type] }
    setToasts((current) => [...current, toast].slice(-MAX_VISIBLE))
    return id
  }, [])

  const api = useMemo(
    () => ({
      show,
      dismiss,
      success: (message, options) => show({ ...options, type: 'success', message }),
      error: (message, options) => show({ ...options, type: 'error', message }),
      warning: (message, options) => show({ ...options, type: 'warning', message }),
      info: (message, options) => show({ ...options, type: 'info', message }),
    }),
    [show, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <section className="toast-viewport" aria-label="Mensagens do sistema">
          {toasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </section>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}
