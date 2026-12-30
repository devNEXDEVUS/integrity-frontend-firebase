import { useCallback, useState } from 'react'

/** Minimal form state: values, onChange helpers and an error that may point to a field. */
export function useForm(initial) {
  const [values, setValues] = useState(initial)
  const [error, setError] = useState(null)
  const set = useCallback((name, value) => setValues((v) => ({ ...v, [name]: value })), [])
  const bind = (name) => ({
    name,
    value: values[name] ?? '',
    onChange: (e) => set(name, e.target.type === 'checkbox' ? e.target.checked : e.target.value),
  })
  /** Message for a field when the last ValidationError pointed to it. */
  const fieldError = (name) => (error?.field === name ? error.message : null)
  /** Message when the error is not tied to a visible field. */
  const formError = error && !error.field ? error.message : error?.field && !(error.field in values) ? error.message : null
  return { values, setValues, set, bind, error, setError, fieldError, formError }
}
