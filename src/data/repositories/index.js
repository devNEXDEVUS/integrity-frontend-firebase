import {
  assignmentMapper, companyMapper, deviceMapper, reportMapper, syncSessionMapper,
  thresholdMapper, userMapper, wellMapper, wellSessionMapper,
} from '../mappers/remote.js'
import { FirebaseCollection } from './FirebaseCollection.js'

/** Who is this uid (super admin? which company? profile). Denied reads mean "no". */
export class FirebaseIdentityRepository {
  constructor(gateway) { this.gateway = gateway }
  async isSuperAdmin(uid) { return (await this.gateway.readOrNull(`superAdmins/${uid}`)) === true }
  async getUserCompanyId(uid) {
    const index = await this.gateway.readOrNull(`userIndex/${uid}`)
    return typeof index?.companyId === 'string' ? index.companyId : null
  }
  async getProfile(companyId, uid) {
    const raw = await this.gateway.readOrNull(`users/${companyId}/${uid}`)
    return raw ? userMapper.fromRemote(raw, uid) : null
  }
}

/** /companies/{cid} (not partitioned: the company IS the partition). */
export class FirebaseCompanyRepository {
  constructor(gateway) { this.gateway = gateway }
  async list() {
    const raw = (await this.gateway.read('companies')) ?? {}
    return Object.entries(raw).map(([id, v]) => companyMapper.fromRemote(v, id))
  }
  async get(companyId) {
    const raw = await this.gateway.read(`companies/${companyId}`)
    return raw ? companyMapper.fromRemote(raw, companyId) : null
  }
  async save(company) {
    await this.gateway.writeAtomic({ [`companies/${company.id}`]: companyMapper.toRemote(company) })
  }
}

export class FirebaseUserRepository {
  constructor(gateway) {
    this.gateway = gateway
    this.users = new FirebaseCollection(gateway, 'users', userMapper)
  }
  list(companyId) { return this.users.list(companyId) }
  get(companyId, uid) { return this.users.get(companyId, uid) }
  save(user) { return this.users.save(user) }
  /** Profile + userIndex in ONE atomic write (same shape the app pushes). */
  async createProfile(user) {
    const [path, value] = this.users.entry(user)
    await this.gateway.writeAtomic({ [path]: value, [`userIndex/${user.id}`]: { companyId: user.companyId } })
  }
}

/** Simple partitioned repositories: the collection already provides list/get/save. */
export const createWellRepository = (gateway) => new FirebaseCollection(gateway, 'wells', wellMapper)
export const createAssignmentRepository = (gateway) => new FirebaseCollection(gateway, 'wellAssignments', assignmentMapper)
export const createThresholdRepository = (gateway) => new FirebaseCollection(gateway, 'alarmThresholds', thresholdMapper)

export class FirebaseReportRepository {
  constructor(gateway) { this.reports = new FirebaseCollection(gateway, 'operatorReports', reportMapper) }
  list(companyId) { return this.reports.list(companyId) }
}

export class FirebaseDeviceRepository {
  constructor(gateway) { this.devices = new FirebaseCollection(gateway, 'devices', deviceMapper) }
  list(companyId) { return this.devices.list(companyId) }
}

/** Recordings written by the app. Read-only from the panel. */
export class FirebaseSessionRepository {
  constructor(gateway) {
    this.gateway = gateway
    this.syncSessions = new FirebaseCollection(gateway, 'syncSessions', syncSessionMapper)
    this.wellSessions = new FirebaseCollection(gateway, 'wellSessions', wellSessionMapper)
  }
  listSyncSessions(companyId) { return this.syncSessions.list(companyId) }
  getSyncSession(companyId, id) { return this.syncSessions.get(companyId, id) }
  listWellSessions(companyId) { return this.wellSessions.list(companyId) }
  getWellSession(companyId, id) { return this.wellSessions.get(companyId, id) }
  /** Raw chunks {"0": {s,t,p,b,c}, ...}; decoding is domain logic. */
  async getLogChunks(companyId, syncSessionId) {
    return (await this.gateway.read(`pressureLogs/${companyId}/${syncSessionId}`)) ?? {}
  }
}
