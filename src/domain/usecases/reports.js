import { isActive, toEpochMs } from '../model/common.js'
import { can, ensure } from '../policies/permissions.js'

/** Operator reports (written from the app; read-only in the panel), with names resolved. */
export class ListReportsUseCase {
  constructor({ reports, users, wells }) { Object.assign(this, { reports, users, wells }) }
  async execute(principal, companyId, { wellId = null } = {}) {
    ensure(can.viewCompany(principal, companyId))
    const [reports, users, wells] = await Promise.all([
      this.reports.list(companyId),
      this.users.list(companyId),
      this.wells.list(companyId),
    ])
    const userName = new Map(users.map((u) => [u.id, u.name]))
    const wellName = new Map(wells.map((w) => [w.id, w.name]))
    return reports
      .filter(isActive)
      .filter((r) => !wellId || r.wellId === wellId)
      .map((r) => ({ ...r, operatorName: userName.get(r.operatorUid) ?? '—', wellName: wellName.get(r.wellId) ?? '—' }))
      .sort((a, b) => (toEpochMs(b.reportDate) ?? 0) - (toEpochMs(a.reportDate) ?? 0))
  }
}
