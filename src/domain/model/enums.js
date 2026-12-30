/** Values shared with the mobile app — persisted as these exact strings. */

export const Role = Object.freeze({ ADMIN: 'admin', OPERATOR: 'operator', VIEWER: 'viewer' })
export const ROLE_LABELS = Object.freeze({
  [Role.ADMIN]: 'Administrador',
  [Role.OPERATOR]: 'Operador',
  [Role.VIEWER]: 'Consulta',
})
/** Unknown role -> least privilege (same rule as the app). */
export const parseRole = (v) => (Object.values(Role).includes(v) ? v : Role.VIEWER)

export const PointLabel = Object.freeze({ HIGH: 'alta', LOW: 'baja' })
export const POINT_LABELS = Object.freeze({ [PointLabel.HIGH]: 'Alta', [PointLabel.LOW]: 'Baja' })

export const WellStatus = Object.freeze({
  FLOWING: 'FLOWING', SHUT_IN: 'SHUT_IN', INJECTING: 'INJECTING', OTHER: 'OTHER',
})
export const WELL_STATUS_LABELS = Object.freeze({
  FLOWING: 'Fluyendo', SHUT_IN: 'Cerrado', INJECTING: 'Inyectando', OTHER: 'Otro',
})

export const WellSessionStatus = Object.freeze({ ACTIVE: 'ACTIVE', DONE: 'DONE' })
export const SyncSessionStatus = Object.freeze({ PENDING: 'PENDING', SYNCED: 'SYNCED' })
