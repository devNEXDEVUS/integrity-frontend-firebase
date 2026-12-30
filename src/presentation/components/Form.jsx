/** Form controls with label + error message. Pass `error` (string) to show a field error. */

const control =
  'block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-800 shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:bg-slate-100'

const border = (error) => (error ? 'border-red-400' : 'border-slate-300')

export function Field({ label, htmlFor, error, hint, required, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-slate-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export function TextInput({ label, error, hint, required, id, className, ...props }) {
  const inputId = id ?? props.name
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={className}>
      <input id={inputId} className={`${control} ${border(error)}`} aria-invalid={Boolean(error)} required={required} {...props} />
    </Field>
  )
}

export function TextArea({ label, error, hint, id, className, rows = 3, ...props }) {
  const inputId = id ?? props.name
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} className={className}>
      <textarea id={inputId} rows={rows} className={`${control} ${border(error)}`} aria-invalid={Boolean(error)} {...props} />
    </Field>
  )
}

/** options: [{value, label}] */
export function Select({ label, error, hint, id, options, placeholder, className, required, ...props }) {
  const inputId = id ?? props.name
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={className}>
      <select id={inputId} className={`${control} ${border(error)}`} aria-invalid={Boolean(error)} required={required} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </Field>
  )
}

export function Checkbox({ label, id, checked, ...props }) {
  const inputId = id ?? props.name
  return (
    <label htmlFor={inputId} className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
      <input id={inputId} type="checkbox" checked={Boolean(checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" {...props} />
      {label}
    </label>
  )
}
