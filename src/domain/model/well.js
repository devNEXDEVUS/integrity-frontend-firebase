import { ValidationError } from '../errors.js'
import { optionalNumber, optionalText, requiredText } from '../validation.js'
import { PointLabel } from './enums.js'

/**
 * @typedef {{id:string,label:string,description:string|null}} WellPoint
 * @typedef {{id:string,name:string,location:string|null,latitude:number|null,longitude:number|null,
 *   companyId:string,createdAt:number,updatedAt:number,deletedAt:number|null,points:WellPoint[]}} Well
 */

/** Every well has the points "alta" and "baja" (the app records into them). */
function ensurePoints(points, newId) {
  const out = points.map((p) => ({ id: p.id, label: p.label, description: p.description ?? null }))
  for (const label of [PointLabel.HIGH, PointLabel.LOW]) {
    if (!out.some((p) => p.label === label)) out.push({ id: newId(), label, description: null })
  }
  return out
}

/** Draft {name, location, latitude, longitude} -> Well. */
export function buildWell(draft, { id, companyId, now, newId, existing = null }) {
  const latitude = optionalNumber(draft.latitude, 'latitude', 'La latitud', { min: -90, max: 90 })
  const longitude = optionalNumber(draft.longitude, 'longitude', 'La longitud', { min: -180, max: 180 })
  if ((latitude === null) !== (longitude === null)) {
    throw new ValidationError('Indica latitud y longitud, o ninguna de las dos', 'latitude')
  }
  return Object.freeze({
    id: existing?.id ?? id,
    name: requiredText(draft.name, 'name', 'El nombre del pozo', 120),
    location: optionalText(draft.location, 'location', 'La ubicación', 200),
    latitude,
    longitude,
    companyId: existing?.companyId ?? companyId,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    deletedAt: existing?.deletedAt ?? null,
    points: ensurePoints(existing?.points ?? [], newId),
  })
}
