import { ValidationError } from './errors.js'

/** Small, framework-free validators shared by the entity factories. */

export function requiredText(value, field, label, max = 120) {
  const v = typeof value === 'string' ? value.trim() : ''
  if (!v) throw new ValidationError(`${label} es obligatorio`, field)
  if (v.length > max) throw new ValidationError(`${label} admite máximo ${max} caracteres`, field)
  return v
}

export function optionalText(value, field, label, max = 500) {
  const v = typeof value === 'string' ? value.trim() : ''
  if (v.length > max) throw new ValidationError(`${label} admite máximo ${max} caracteres`, field)
  return v || null
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function email(value, field = 'email') {
  const v = String(value ?? '').trim().toLowerCase()
  if (!EMAIL_RE.test(v) || v.length > 254) throw new ValidationError('Correo no válido', field)
  return v
}

/** Accepts numbers or numeric strings ("12,5" too). Empty -> null. */
export function optionalNumber(value, field, label, { min = -Infinity, max = Infinity } = {}) {
  if (value === '' || value === null || value === undefined) return null
  const n = typeof value === 'number' ? value : Number(String(value).trim().replace(',', '.'))
  if (!Number.isFinite(n)) throw new ValidationError(`${label} debe ser un número`, field)
  if (n < min || n > max) throw new ValidationError(`${label} debe estar entre ${min} y ${max}`, field)
  return n
}

export function oneOf(value, allowed, field, label) {
  if (!allowed.includes(value)) throw new ValidationError(`${label} no es válido`, field)
  return value
}
