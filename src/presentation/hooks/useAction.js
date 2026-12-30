import { useCallback, useState } from 'react'
import { useToast } from '../context/contexts.js'

/**
 * Runs a mutation with pending state + toasts.
 * `const { run, pending } = useAction()` ; `await run(() => uc.x.execute(...), { success: 'Guardado' })`
 * Returns {ok, value|error}. Pass `onError` to handle errors yourself (e.g. form field errors).
 */
export function useAction() {
  const toast = useToast()
  const [pending, setPending] = useState(false)
  const run = useCallback(
    async (fn, { success, onError } = {}) => {
      setPending(true)
      try {
        const value = await fn()
        if (success) toast.success(typeof success === 'function' ? success(value) : success)
        return { ok: true, value }
      } catch (error) {
        if (onError) onError(error)
        else toast.error(error.message || 'Ocurrió un error')
        return { ok: false, error }
      } finally {
        setPending(false)
      }
    },
    [toast],
  )
  return { run, pending }
}
