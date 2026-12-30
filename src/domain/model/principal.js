import { parseRole } from './enums.js'

/**
 * The signed-in person as the panel sees them.
 * isSuperAdmin: platform owner (/superAdmins/{uid}); may have no company.
 * companyId/role: from /userIndex + /users/{cid}/{uid}; null for a pure super admin.
 */
export function createPrincipal({ uid, email, name, isSuperAdmin = false, companyId = null, role = null }) {
  return Object.freeze({
    uid,
    email: email ?? '',
    name: name || email || 'Usuario',
    isSuperAdmin: Boolean(isSuperAdmin),
    companyId: companyId ?? null,
    role: companyId ? parseRole(role) : null,
  })
}
