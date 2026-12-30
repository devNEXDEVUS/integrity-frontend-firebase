import { DomainError, NotFoundError, ValidationError } from '../errors.js'
import { markDeleted, markRestored } from '../model/common.js'
import { Role } from '../model/enums.js'
import { buildUserProfile } from '../model/user.js'
import { can, ensure } from '../policies/permissions.js'

const byName = (a, b) => a.name.localeCompare(b.name, 'es')

export class ListUsersUseCase {
  constructor({ users }) { this.users = users }
  async execute(principal, companyId) {
    ensure(can.viewCompany(principal, companyId))
    return (await this.users.list(companyId)).sort(byName)
  }
}

/**
 * Creates the login account (random password, never shown) + profile + userIndex, then sends
 * the password-reset e-mail so the person sets their own password. Same flow as the app.
 */
export class CreateUserUseCase {
  constructor({ auth, users, clock, ids }) { Object.assign(this, { auth, users, clock, ids }) }
  async execute(principal, companyId, draft) {
    ensure(can.manageCompany(principal, companyId), 'Solo un administrador puede crear usuarios')
    const now = this.clock.now()
    // Validate BEFORE creating the auth account, so a bad form never leaves an orphan account.
    const preview = buildUserProfile(draft, { id: 'pending', companyId, now })
    const uid = await this.auth.createAccount(preview.email, this.randomPassword())
    const profile = Object.freeze({ ...preview, id: uid })
    await this.users.createProfile(profile)
    let inviteSent = true
    try { await this.auth.sendPasswordReset(profile.email) } catch { inviteSent = false }
    return { profile, inviteSent }
  }

  randomPassword() {
    return `${this.ids.newId().replace(/-/g, '')}${this.ids.newId().slice(0, 8)}Aa1!`
  }
}

async function getUserOrThrow(users, companyId, uid) {
  const user = await users.get(companyId, uid)
  if (!user) throw new NotFoundError('El usuario no existe')
  return user
}

/** Edit name / role. An admin cannot remove their own admin role (would lock themselves out). */
export class UpdateUserUseCase {
  constructor({ users, clock }) { Object.assign(this, { users, clock }) }
  async execute(principal, companyId, uid, draft) {
    ensure(can.manageCompany(principal, companyId), 'Solo un administrador puede editar usuarios')
    const existing = await getUserOrThrow(this.users, companyId, uid)
    if (uid === principal.uid && !principal.isSuperAdmin && draft.role !== Role.ADMIN) {
      throw new ValidationError('No puedes quitarte el rol de administrador a ti mismo', 'role')
    }
    const updated = buildUserProfile(draft, { companyId, now: this.clock.now(), existing })
    await this.users.save(updated)
    return updated
  }
}

/** Deactivate / reactivate. Deactivated users lose all access (enforced by the rules). */
export class SetUserActiveUseCase {
  constructor({ users, clock }) { Object.assign(this, { users, clock }) }
  async execute(principal, companyId, uid, active) {
    ensure(can.manageCompany(principal, companyId), 'Solo un administrador puede dar de baja usuarios')
    if (uid === principal.uid) throw new DomainError('No puedes darte de baja a ti mismo')
    const user = await getUserOrThrow(this.users, companyId, uid)
    const now = this.clock.now()
    const updated = active ? markRestored(user, now) : markDeleted(user, now)
    await this.users.save(updated)
    return updated
  }
}

export class ResendInviteUseCase {
  constructor({ auth, users }) { Object.assign(this, { auth, users }) }
  async execute(principal, companyId, uid) {
    ensure(can.manageCompany(principal, companyId))
    const user = await getUserOrThrow(this.users, companyId, uid)
    await this.auth.sendPasswordReset(user.email)
    return user.email
  }
}
