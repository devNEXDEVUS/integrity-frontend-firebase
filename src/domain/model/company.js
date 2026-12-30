import { optionalText, requiredText } from '../validation.js'

/** @typedef {{id:string,name:string,rut:string|null,phone:string|null,createdAt:number,updatedAt:number,deletedAt:number|null}} Company */

/** Builds a new or updated company from a form draft {name, rut, phone}. */
export function buildCompany(draft, { id, now, existing = null }) {
  return Object.freeze({
    id: existing?.id ?? id,
    name: requiredText(draft.name, 'name', 'El nombre', 120),
    rut: optionalText(draft.rut, 'rut', 'El RUT / NIT', 40),
    phone: optionalText(draft.phone, 'phone', 'El teléfono', 40),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    deletedAt: existing?.deletedAt ?? null,
  })
}
