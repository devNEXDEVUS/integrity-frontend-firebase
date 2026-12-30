import { ROLE_LABELS } from '../../domain/model/enums.js'

const TONES = {
  green: 'bg-brand-100 text-brand-800',
  gray: 'bg-slate-100 text-slate-700',
  red: 'bg-red-100 text-red-800',
  blue: 'bg-sky-100 text-sky-800',
  amber: 'bg-amber-100 text-amber-800',
  purple: 'bg-violet-100 text-violet-800',
}

export function Badge({ tone = 'gray', children }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>
}

const ROLE_TONES = { admin: 'purple', operator: 'blue', viewer: 'gray' }

export function RoleBadge({ role, isSuperAdmin = false }) {
  if (isSuperAdmin && !role) return <Badge tone="amber">Superadmin</Badge>
  return <Badge tone={ROLE_TONES[role] ?? 'gray'}>{ROLE_LABELS[role] ?? role ?? '—'}</Badge>
}

export function ActiveBadge({ deletedAt }) {
  return deletedAt ? <Badge tone="red">Inactivo</Badge> : <Badge tone="green">Activo</Badge>
}

// Same colours as the chart series (Alta green, Baja blue).
const POINT_TONES = { alta: 'green', baja: 'blue' }
const POINT_NAMES = { alta: 'Alta', baja: 'Baja' }

export function PointBadge({ label }) {
  return <Badge tone={POINT_TONES[label] ?? 'gray'}>{POINT_NAMES[label] ?? label ?? 'Punto'}</Badge>
}

/** Work session state: ACTIVE while the operator is still recording, DONE once closed. */
export function SessionStatusBadge({ status }) {
  return status === 'ACTIVE' ? <Badge tone="amber">En curso</Badge> : <Badge tone="gray">Finalizada</Badge>
}
