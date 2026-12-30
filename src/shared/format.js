/**
 * Pure formatting helpers (no framework). Used by the domain (exports) and the UI.
 * Dates are shown in the browser's local time zone.
 */
const pad = (n) => String(n).padStart(2, '0')

/** "2026-12-27 17:03:12" in local time, or "—". */
export function formatDateTime(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(Number(ms))) return '—'
  const d = new Date(Number(ms))
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export function formatDate(ms) {
  return ms ? formatDateTime(ms).slice(0, 10) : '—'
}

/** "1 h 05 min", "12 min 03 s". */
export function formatDuration(ms) {
  if (ms === null || ms === undefined || ms < 0) return '—'
  const s = Math.round(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h} h ${pad(m)} min`
  if (m > 0) return `${m} min ${pad(sec)} s`
  return `${sec} s`
}

export function formatNumber(n, decimals = 2) {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—'
  return Number(n).toLocaleString('es', { minimumFractionDigits: 0, maximumFractionDigits: decimals })
}

/** Local UTC offset like "UTC-05:00" (for export headers). */
export function localUtcOffset(date = new Date()) {
  const minutes = -date.getTimezoneOffset()
  const sign = minutes >= 0 ? '+' : '-'
  const abs = Math.abs(minutes)
  return `UTC${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
}

export function slugify(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 40) || 'sin-nombre'
}
