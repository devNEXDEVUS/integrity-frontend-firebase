/**
 * In-memory adapters for unit tests (no Firebase). They implement the same ports as src/data.
 */
import { createPrincipal } from '../model/principal.js'

export class MemoryCollection {
  constructor(items = []) {
    this.items = new Map(items.map((i) => [i.id, i]))
  }
  async list() { return [...this.items.values()] }
  async get(_companyId, id) { return this.items.get(id ?? _companyId) ?? null }
  async save(entity) { this.items.set(entity.id, entity) }
}

export class MemoryUsers extends MemoryCollection {
  constructor(items) { super(items); this.index = new Map() }
  async createProfile(user) { this.items.set(user.id, user); this.index.set(user.id, user.companyId) }
}

export class FakeAuth {
  constructor({ googleResult = null, createdUid = 'new-uid', failReset = false } = {}) {
    Object.assign(this, { googleResult, createdUid, failReset })
    this.calls = []
  }
  async signInWithEmail(email) { this.calls.push(['signInWithEmail', email]); return { uid: 'u1', email, isNewUser: false } }
  async signInWithGoogle() { this.calls.push(['signInWithGoogle']); return this.googleResult }
  async signOut() { this.calls.push(['signOut']) }
  async sendPasswordReset(email) {
    this.calls.push(['sendPasswordReset', email])
    if (this.failReset) throw new Error('smtp')
  }
  async deleteCurrentUser() { this.calls.push(['deleteCurrentUser']) }
  onAuthChanged() { return () => {} }
  async createAccount(email) { this.calls.push(['createAccount', email]); return this.createdUid }
  async changePassword() { this.calls.push(['changePassword']) }
}

export const fixedClock = (now = 1_700_000_000_000) => ({ now: () => now })

export const sequentialIds = () => {
  let n = 0
  return { newId: () => `id-${++n}` }
}

export const admin = (companyId = 'c1') => createPrincipal({ uid: 'admin-1', email: 'a@x.com', companyId, role: 'admin' })
export const viewer = (companyId = 'c1') => createPrincipal({ uid: 'viewer-1', email: 'v@x.com', companyId, role: 'viewer' })
export const superAdmin = () => createPrincipal({ uid: 'root', email: 'root@x.com', isSuperAdmin: true })
