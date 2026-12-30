import { describe, expect, it } from 'vitest'
import { PermissionError, ValidationError } from '../errors.js'
import { can } from '../policies/permissions.js'
import { createPrincipal } from '../model/principal.js'
import { ResolvePrincipalUseCase, SignInWithGoogleUseCase } from './auth.js'
import { CreateUserUseCase, SetUserActiveUseCase, UpdateUserUseCase } from './users.js'
import { SaveThresholdUseCase } from './thresholds.js'
import { SaveCompanyUseCase } from './companies.js'
import { FakeAuth, MemoryCollection, MemoryUsers, admin, fixedClock, sequentialIds, superAdmin, viewer } from '../testing/fakes.js'

describe('permissions', () => {
  it('operators cannot use the panel', () => {
    expect(can.usePanel(createPrincipal({ uid: 'o', companyId: 'c1', role: 'operator' }))).toBe(false)
  })
  it('company admins only manage their own company', () => {
    expect(can.manageCompany(admin('c1'), 'c1')).toBe(true)
    expect(can.manageCompany(admin('c1'), 'c2')).toBe(false)
    expect(can.manageCompany(superAdmin(), 'c2')).toBe(true)
  })
})

describe('ResolvePrincipalUseCase', () => {
  const identity = ({ superAdmin: isSuper = false, companyId = null, profile = null } = {}) => ({
    isSuperAdmin: async () => isSuper,
    getUserCompanyId: async () => companyId,
    getProfile: async () => profile,
  })
  const authUser = { uid: 'u1', email: 'u@x.com' }

  it('rejects accounts without a company', async () => {
    await expect(new ResolvePrincipalUseCase({ identity: identity() }).execute(authUser)).rejects.toThrow(/no está registrada/)
  })
  it('rejects deactivated users', async () => {
    const id = identity({ companyId: 'c1', profile: { name: 'U', role: 'admin', deletedAt: 5 } })
    await expect(new ResolvePrincipalUseCase({ identity: id }).execute(authUser)).rejects.toThrow(/baja/)
  })
  it('rejects operators', async () => {
    const id = identity({ companyId: 'c1', profile: { name: 'U', role: 'operator', deletedAt: null } })
    await expect(new ResolvePrincipalUseCase({ identity: id }).execute(authUser)).rejects.toThrow(PermissionError)
  })
  it('accepts a super admin without company', async () => {
    const p = await new ResolvePrincipalUseCase({ identity: identity({ superAdmin: true }) }).execute(authUser)
    expect(p).toMatchObject({ isSuperAdmin: true, companyId: null, role: null })
  })
})

describe('SignInWithGoogleUseCase', () => {
  it('deletes a Google account that was not created by an admin', async () => {
    const auth = new FakeAuth({ googleResult: { uid: 'g', email: 'g@gmail.com', isNewUser: true } })
    await expect(new SignInWithGoogleUseCase({ auth }).execute()).rejects.toThrow(/g@gmail.com no está habilitada/)
    expect(auth.calls).toContainEqual(['deleteCurrentUser'])
  })
})

describe('users', () => {
  const deps = (extra = {}) => ({ auth: new FakeAuth(), users: new MemoryUsers(), clock: fixedClock(), ids: sequentialIds(), ...extra })

  it('validates the form before creating the auth account', async () => {
    const d = deps()
    await expect(new CreateUserUseCase(d).execute(admin(), 'c1', { name: '', email: 'x@y.com', role: 'operator' })).rejects.toThrow(ValidationError)
    expect(d.auth.calls).toEqual([])
  })
  it('creates account + profile + index and sends the invite', async () => {
    const d = deps()
    const { profile, inviteSent } = await new CreateUserUseCase(d).execute(admin(), 'c1', { name: 'Ana', email: ' Ana@X.com ', role: 'operator' })
    expect(profile).toMatchObject({ id: 'new-uid', email: 'ana@x.com', companyId: 'c1', role: 'operator' })
    expect(d.users.index.get('new-uid')).toBe('c1')
    expect(inviteSent).toBe(true)
  })
  it('reports when the invite e-mail failed', async () => {
    const d = deps({ auth: new FakeAuth({ failReset: true }) })
    const r = await new CreateUserUseCase(d).execute(admin(), 'c1', { name: 'Ana', email: 'ana@x.com', role: 'viewer' })
    expect(r.inviteSent).toBe(false)
  })
  it('viewers cannot create users', async () => {
    await expect(new CreateUserUseCase(deps()).execute(viewer(), 'c1', { name: 'A', email: 'a@b.co', role: 'viewer' })).rejects.toThrow(PermissionError)
  })
  it('an admin cannot remove their own admin role nor deactivate themselves', async () => {
    const me = { id: 'admin-1', name: 'Me', email: 'a@x.com', role: 'admin', companyId: 'c1', createdAt: 1, updatedAt: 1, deletedAt: null }
    const users = new MemoryUsers([me])
    await expect(new UpdateUserUseCase({ users, clock: fixedClock() }).execute(admin(), 'c1', 'admin-1', { name: 'Me', role: 'viewer' })).rejects.toThrow(/ti mismo/)
    await expect(new SetUserActiveUseCase({ users, clock: fixedClock() }).execute(admin(), 'c1', 'admin-1', false)).rejects.toThrow(/ti mismo/)
  })
})

describe('thresholds and companies', () => {
  it('allows one active threshold per scope', async () => {
    const thresholds = new MemoryCollection()
    const uc = new SaveThresholdUseCase({ thresholds, clock: fixedClock(), ids: sequentialIds() })
    await uc.execute(admin(), 'c1', { maxPsi: 100 })
    await expect(uc.execute(admin(), 'c1', { maxPsi: 200 })).rejects.toThrow(/Ya existe/)
  })
  it('only super admins create companies', async () => {
    const d = { companies: new MemoryCollection(), clock: fixedClock(), ids: sequentialIds() }
    await expect(new SaveCompanyUseCase(d).execute(admin(), { name: 'X' })).rejects.toThrow(PermissionError)
    const c = await new SaveCompanyUseCase(d).execute(superAdmin(), { name: ' Acme ' })
    expect(c).toMatchObject({ id: 'id-1', name: 'Acme', deletedAt: null })
  })
})
