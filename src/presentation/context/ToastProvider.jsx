import { useCallback, useMemo, useState } from 'react'
import { ToastContext } from './contexts.js'

const TONES = {
  success: 'border-brand-200 bg-brand-50 text-brand-900',
  error: 'border-red-200 bg-red-50 text-red-900',
  info: 'border-slate-200 bg-white text-slate-800',
}

/** Short notifications (bottom-right). Errors stay longer. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), [])
  const push = useCallback(
    (tone, message) => {
      const id = crypto.randomUUID()
      setToasts((list) => [...list.slice(-3), { id, tone, message }])
      setTimeout(() => dismiss(id), tone === 'error' ? 8000 : 4000)
    },
    [dismiss],
  )
  const value = useMemo(
    () => ({ success: (m) => push('success', m), error: (m) => push('error', m), info: (m) => push('info', m) }),
    [push],
  )
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={`rounded-lg border px-4 py-3 text-sm shadow-md ${TONES[t.tone]}`}>
            <div className="flex items-start justify-between gap-3">
              <span>{t.message}</span>
              <button type="button" className="text-current opacity-60 hover:opacity-100" onClick={() => dismiss(t.id)} aria-label="Cerrar">×</button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
