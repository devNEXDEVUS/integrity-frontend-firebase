import { ValidationError } from '../errors.js'
import { optionalNumber } from '../validation.js'
import { PointLabel } from './enums.js'

/**
 * Pressure alarm rule. Scope resolution in the app: well+point > well > company default.
 * @typedef {{id:string,companyId:string,wellId:string|null,pointLabel:string|null,minPsi:number|null,
 *   maxPsi:number|null,maxRatePsiPerMin:number|null,enabled:boolean,createdAt:number,updatedAt:number,
 *   deletedAt:number|null}} AlarmThreshold
 */

export function buildThreshold(draft, { id, companyId, now, existing = null }) {
  const wellId = draft.wellId || null
  const pointLabel = draft.pointLabel || null
  if (pointLabel && !Object.values(PointLabel).includes(pointLabel)) {
    throw new ValidationError('El punto no es válido', 'pointLabel')
  }
  if (pointLabel && !wellId) {
    throw new ValidationError('Para elegir un punto primero elige un pozo', 'pointLabel')
  }
  const minPsi = optionalNumber(draft.minPsi, 'minPsi', 'El mínimo', { min: 0, max: 100000 })
  const maxPsi = optionalNumber(draft.maxPsi, 'maxPsi', 'El máximo', { min: 0, max: 100000 })
  const maxRate = optionalNumber(draft.maxRatePsiPerMin, 'maxRatePsiPerMin', 'El cambio por minuto', { min: 0.01, max: 100000 })
  if (minPsi === null && maxPsi === null && maxRate === null) {
    throw new ValidationError('Define al menos un límite: mínimo, máximo o cambio por minuto', 'minPsi')
  }
  if (minPsi !== null && maxPsi !== null && minPsi >= maxPsi) {
    throw new ValidationError('El mínimo debe ser menor que el máximo', 'minPsi')
  }
  return Object.freeze({
    id: existing?.id ?? id,
    companyId: existing?.companyId ?? companyId,
    wellId,
    pointLabel,
    minPsi,
    maxPsi,
    maxRatePsiPerMin: maxRate,
    enabled: draft.enabled !== false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    deletedAt: existing?.deletedAt ?? null,
  })
}

/** Two active rules with the same key would be ambiguous for the app. */
export const thresholdScopeKey = (t) => `${t.wellId ?? '*'}|${t.pointLabel ?? '*'}`
