import { email, oneOf, requiredText } from '../validation.js'
import { Role } from './enums.js'

/** @typedef {{id:string,name:string,email:string,role:string,companyId:string,createdAt:number,updatedAt:number,deletedAt:number|null}} UserProfile */

const ROLES = Object.values(Role)

/**
 * New profile (draft {name, email, role}) or update of an existing one (name, role).
 * The e-mail of an existing account cannot change from the panel (it is the login).
 */
export function buildUserProfile(draft, { id, companyId, now, existing = null }) {
  return Object.freeze({
    id: existing?.id ?? id,
    name: requiredText(draft.name, 'name', 'El nombre', 120),
    email: existing?.email ?? email(draft.email),
    role: oneOf(draft.role, ROLES, 'role', 'El rol'),
    companyId: existing?.companyId ?? companyId,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    deletedAt: existing?.deletedAt ?? null,
  })
}
