import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface ToastData {
  id: number
  message: string
  variant: 'success' | 'error' | 'info'
}

let listeners: Array<(toast: ToastData) => void> = []
let counter = 0

export function pushToast(message: string, variant: ToastData['variant'] = 'info') {
  const toast: ToastData = { id: counter++, message, variant }
  listeners.forEach((listener) => listener(toast))
}

const VARIANT_CLASSES: Record<ToastData['variant'], string> = {
  success: 'bg-emerald-600',
  error: 'bg-red-600',
  info: 'bg-gray-800 dark:bg-gray-700',
}

export function ToastHost(): ReactNode {
  const [toasts, setToasts] = useState<ToastData[]>([])

  useEffect(() => {
    const listener = (toast: ToastData) => {
      setToasts((prev) => [...prev, toast])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id))
      }, 3500)
    }
    listeners.push(listener)
    return () => {
      listeners = listeners.filter((l) => l !== listener)
    }
  }, [])

  if (toasts.length === 0) return null

  return createPortal(
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`animate-[fadeIn_0.2s_ease-out] rounded-lg px-4 py-2.5 text-sm text-white shadow-lg ${VARIANT_CLASSES[toast.variant]}`}
        >
          {toast.message}
        </div>
      ))}
    </div>,
    document.body,
  )
}
