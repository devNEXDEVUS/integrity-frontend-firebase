import { deleteApp, initializeApp } from 'firebase/app'
import {
  EmailAuthProvider, GoogleAuthProvider, createUserWithEmailAndPassword, getAdditionalUserInfo,
  inMemoryPersistence, initializeAuth, onAuthStateChanged, reauthenticateWithCredential,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updatePassword,
} from 'firebase/auth'
import { DomainError } from '../../domain/errors.js'
import { mapAuthError } from '../firebase/errors.js'

const toAuthUser = (user) => ({ uid: user.uid, email: user.email, displayName: user.displayName })

/** Firebase Authentication adapter (implements AuthServicePort). */
export class FirebaseAuthService {
  constructor({ auth, firebaseConfig }) {
    this.auth = auth
    this.firebaseConfig = firebaseConfig
  }

  async #call(fn) {
    try {
      return await fn()
    } catch (e) {
      throw mapAuthError(e)
    }
  }

  signInWithEmail(email, password) {
    return this.#call(async () => {
      const cred = await signInWithEmailAndPassword(this.auth, email, password)
      return { ...toAuthUser(cred.user), isNewUser: false }
    })
  }

  signInWithGoogle() {
    return this.#call(async () => {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const cred = await signInWithPopup(this.auth, provider)
      return { ...toAuthUser(cred.user), isNewUser: Boolean(getAdditionalUserInfo(cred)?.isNewUser) }
    })
  }

  signOut() {
    return this.#call(() => signOut(this.auth))
  }

  sendPasswordReset(email) {
    return this.#call(() => sendPasswordResetEmail(this.auth, email))
  }

  deleteCurrentUser() {
    return this.#call(async () => {
      await this.auth.currentUser?.delete()
      await signOut(this.auth)
    })
  }

  onAuthChanged(callback) {
    return onAuthStateChanged(this.auth, (user) => callback(user ? toAuthUser(user) : null))
  }

  /**
   * Creates an account in a throw-away secondary Firebase app (in-memory persistence), so the
   * admin's own session is never replaced. Returns the new uid.
   */
  createAccount(email, password) {
    return this.#call(async () => {
      const app = initializeApp(this.firebaseConfig, `create-user-${crypto.randomUUID()}`)
      try {
        const secondaryAuth = initializeAuth(app, { persistence: inMemoryPersistence })
        const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password)
        await signOut(secondaryAuth)
        return cred.user.uid
      } finally {
        await deleteApp(app)
      }
    })
  }

  changePassword(currentPassword, newPassword) {
    return this.#call(async () => {
      const user = this.auth.currentUser
      if (!user?.email) throw new DomainError('No hay una sesión activa')
      const hasPassword = user.providerData.some((p) => p.providerId === 'password')
      if (!hasPassword) {
        throw new DomainError('Tu cuenta entra con Google; la contraseña se administra en tu cuenta de Google.')
      }
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword))
      await updatePassword(user, newPassword)
    })
  }
}
