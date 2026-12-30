/**
 * PORTS (Dependency Inversion). The domain declares WHAT it needs; `src/data` provides
 * Firebase/browser implementations; `src/di/container.js` wires them and checks at startup
 * that every adapter implements its port (`port.assert(adapter)`), so a missing method fails
 * fast instead of at the first click.
 *
 * Conventions for every repository:
 *  - ids are client-generated UUIDs, timestamps are epoch milliseconds;
 *  - nothing is physically deleted: "delete" = tombstone (`deletedAt`), as the mobile app expects;
 *  - every saved node carries `updatedAt` (the app pulls changes by that field).
 */

/** @param {string} name @param {string[]} methods */
export function definePort(name, methods) {
  return Object.freeze({
    name,
    methods,
    /** @template T @param {T} adapter @returns {T} */
    assert(adapter) {
      const missing = methods.filter((m) => typeof adapter?.[m] !== 'function')
      if (missing.length) throw new Error(`${name}: el adaptador no implementa ${missing.join(', ')}`)
      return adapter
    },
  })
}

/**
 * Authentication provider.
 * signInWithEmail(email, password) -> {uid, email, isNewUser}
 * signInWithGoogle() -> {uid, email, isNewUser}
 * signOut(); sendPasswordReset(email); deleteCurrentUser()
 * onAuthChanged(cb(authUser|null)) -> unsubscribe
 * createAccount(email, password) -> uid   (must NOT replace the current session)
 * changePassword(currentPassword, newPassword)
 */
export const AuthServicePort = definePort('AuthService', [
  'signInWithEmail', 'signInWithGoogle', 'signOut', 'sendPasswordReset',
  'deleteCurrentUser', 'onAuthChanged', 'createAccount', 'changePassword',
])

/** Who is this uid: isSuperAdmin(uid), getUserCompanyId(uid), getProfile(companyId, uid). */
export const IdentityRepositoryPort = definePort('IdentityRepository', [
  'isSuperAdmin', 'getUserCompanyId', 'getProfile',
])

export const CompanyRepositoryPort = definePort('CompanyRepository', ['list', 'get', 'save'])

/** save(user) writes the profile; createProfile(user) also writes the userIndex entry. */
export const UserRepositoryPort = definePort('UserRepository', ['list', 'get', 'save', 'createProfile'])

export const WellRepositoryPort = definePort('WellRepository', ['list', 'get', 'save'])
export const AssignmentRepositoryPort = definePort('AssignmentRepository', ['list', 'save'])
export const ThresholdRepositoryPort = definePort('ThresholdRepository', ['list', 'save'])

/** Recording data written by the app (read-only from the panel). */
export const SessionRepositoryPort = definePort('SessionRepository', [
  'listSyncSessions', 'getSyncSession', 'getLogChunks', 'listWellSessions', 'getWellSession',
])
export const ReportRepositoryPort = definePort('ReportRepository', ['list'])
export const DeviceRepositoryPort = definePort('DeviceRepository', ['list'])

/** toCsv(table) -> Blob ; toXlsx(sheets) -> Promise<Blob>. table = {headers, rows}. */
export const SpreadsheetExporterPort = definePort('SpreadsheetExporter', ['toCsv', 'toXlsx'])

export const ClockPort = definePort('Clock', ['now'])
export const IdGeneratorPort = definePort('IdGenerator', ['newId'])
