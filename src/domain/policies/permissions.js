import { PermissionError } from '../errors.js'
import { Role } from '../model/enums.js'

/**
 * Who may do what in the panel. Mirrors firebase/database.rules.json (the real enforcement):
 * the UI uses these to hide actions, use cases call `ensure` so a forbidden call fails with a
 * clear message before reaching Firebase.
 */
const inCompany = (p, cid) => Boolean(cid) && p.companyId === cid

export const can = Object.freeze({
  /** Panel access: super admins, company admins and viewers. Operators work in the app. */
  usePanel: (p) => p.isSuperAdmin || p.role === Role.ADMIN || p.role === Role.VIEWER,
  manageCompanies: (p) => p.isSuperAdmin,
  viewCompany: (p, cid) => p.isSuperAdmin || inCompany(p, cid),
  manageCompany: (p, cid) => p.isSuperAdmin || (inCompany(p, cid) && p.role === Role.ADMIN),
  writeFieldData: (p, cid) =>
    p.isSuperAdmin || (inCompany(p, cid) && (p.role === Role.ADMIN || p.role === Role.OPERATOR)),
})

/** Throws PermissionError when `allowed` is false. */
export function ensure(allowed, message) {
  if (!allowed) throw new PermissionError(message)
}
