import { PermissionError, ValidationError } from '../errors.js'
import { createPrincipal } from '../model/principal.js'
import { can } from '../policies/permissions.js'
import { email as validEmail } from '../validation.js'

/**
 * Authentication use cases. There is no self sign-up: accounts are created by an admin
 * (or a super admin) and receive a password-reset e-mail.
 */

export class SignInWithEmailUseCase {
  constructor({ auth }) { this.auth = auth }
  /** @returns {Promise<{uid:string,email:string}>} the authenticated account */
  async execute(email, password) {
    const cleanEmail = validEmail(email)
    if (!password) throw new ValidationError('Ingresa la contraseña', 'password')
    return this.auth.signInWithEmail(cleanEmail, password)
  }
}

export class SignInWithGoogleUseCase {
  constructor({ auth }) { this.auth = auth }
  /**
   * Google reuses the existing account when the e-mail matches one the admin created.
   * A Google account that did not exist before is not authorized: it is deleted again so
   * Firebase Auth does not fill up with orphan accounts.
   */
  async execute() {
    const result = await this.auth.signInWithGoogle()
    if (result.isNewUser) {
      try { await this.auth.deleteCurrentUser() } catch { await this.auth.signOut() }
      throw new PermissionError(
        `La cuenta de Google ${result.email ?? ''} no está habilitada. ` +
          'Entra con el correo que te registró el administrador o pídele que te dé de alta.',
      )
    }
    return result
  }
}

export class SignOutUseCase {
  constructor({ auth }) { this.auth = auth }
  execute() { return this.auth.signOut() }
}

export class SendPasswordResetUseCase {
  constructor({ auth }) { this.auth = auth }
  execute(email) { return this.auth.sendPasswordReset(validEmail(email)) }
}

export class ChangePasswordUseCase {
  constructor({ auth }) { this.auth = auth }
  async execute({ current, next, confirmation }) {
    if (!current) throw new ValidationError('Ingresa tu contraseña actual', 'current')
    if (!next || next.length < 8) throw new ValidationError('La nueva contraseña debe tener al menos 8 caracteres', 'next')
    if (next !== confirmation) throw new ValidationError('Las contraseñas no coinciden', 'confirmation')
    if (next === current) throw new ValidationError('La nueva contraseña debe ser distinta de la actual', 'next')
    return this.auth.changePassword(current, next)
  }
}

export class ObserveAuthUseCase {
  constructor({ auth }) { this.auth = auth }
  /** @returns {() => void} unsubscribe */
  execute(callback) { return this.auth.onAuthChanged(callback) }
}

/** Turns an authenticated account into a Principal, or explains why it cannot use the panel. */
export class ResolvePrincipalUseCase {
  constructor({ identity }) { this.identity = identity }
  async execute(authUser) {
    if (!authUser) return null
    const [isSuperAdmin, companyId] = await Promise.all([
      this.identity.isSuperAdmin(authUser.uid),
      this.identity.getUserCompanyId(authUser.uid),
    ])
    const profile = companyId ? await this.identity.getProfile(companyId, authUser.uid) : null
    const activeProfile = profile && !profile.deletedAt ? profile : null

    if (!isSuperAdmin && !activeProfile) {
      throw new PermissionError(
        profile?.deletedAt
          ? 'Tu usuario fue dado de baja. Contacta al administrador de tu empresa.'
          : 'Tu cuenta no está registrada en ninguna empresa. Contacta al administrador.',
      )
    }
    const principal = createPrincipal({
      uid: authUser.uid,
      email: authUser.email,
      name: activeProfile?.name ?? authUser.displayName,
      isSuperAdmin,
      companyId: activeProfile ? companyId : null,
      role: activeProfile?.role,
    })
    if (!can.usePanel(principal)) {
      throw new PermissionError('El panel web es para administradores y usuarios de consulta. Los operadores usan la app móvil.')
    }
    return principal
  }
}
