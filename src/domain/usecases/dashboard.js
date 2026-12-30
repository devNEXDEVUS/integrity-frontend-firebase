import { can, ensure } from '../policies/permissions.js'
import { summarizeCompany } from '../services/dashboard.js'

export class GetDashboardUseCase {
  constructor({ wells, users, sessions, devices, reports, clock }) {
    Object.assign(this, { wells, users, sessions, devices, reports, clock })
  }
  async execute(principal, companyId) {
    ensure(can.viewCompany(principal, companyId))
    const [wells, users, syncSessions, wellSessions, devices, reports] = await Promise.all([
      this.wells.list(companyId),
      this.users.list(companyId),
      this.sessions.listSyncSessions(companyId),
      this.sessions.listWellSessions(companyId),
      this.devices.list(companyId),
      this.reports.list(companyId),
    ])
    return summarizeCompany({ wells, users, syncSessions, wellSessions, devices, reports, now: this.clock.now() })
  }
}
