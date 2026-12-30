import { NotFoundError } from '../errors.js'
import { isActive, toEpochMs } from '../model/common.js'
import { LEGACY_PREFIX, buildRecordings, toPoints } from '../model/recording.js'
import { decodeLogChunks, seriesStats } from '../model/session.js'
import { PointLabel } from '../model/enums.js'
import { can, ensure } from '../policies/permissions.js'
import { buildReadingsTable, buildReportsTable, buildSummaryTable, exportFileName } from '../services/sessionExport.js'

/**
 * Work sessions (one per visit to a well) with their points alta/baja, newest first.
 * Optional filters {wellId, from, to} (epoch ms, on the session start).
 */
export class ListRecordingsUseCase {
  constructor({ sessions }) { this.sessions = sessions }
  async execute(principal, companyId, { wellId = null, from = null, to = null } = {}) {
    ensure(can.viewCompany(principal, companyId))
    const [wellSessions, syncSessions] = await Promise.all([
      this.sessions.listWellSessions(companyId),
      this.sessions.listSyncSessions(companyId),
    ])
    return buildRecordings({ wellSessions, syncSessions })
      .filter((r) => !wellId || r.wellId === wellId)
      .filter((r) => from === null || (r.start ?? 0) >= from)
      .filter((r) => to === null || (r.start ?? 0) <= to)
  }
}

/**
 * One work session: its points (each with device and stats), all readings decoded and merged
 * per series, and the operator reports linked to it.
 */
export class GetSessionDetailUseCase {
  constructor({ sessions, wells, reports, users }) { Object.assign(this, { sessions, wells, reports, users }) }

  async execute(principal, companyId, recordingId) {
    ensure(can.viewCompany(principal, companyId))
    const { wellSession, syncs } = await this.#load(companyId, recordingId)
    if (!syncs.length) throw new NotFoundError('La sesión no existe o no tiene puntos registrados')

    const wellId = wellSession?.wellId ?? syncs[0].wellId
    const [chunksPerSync, well, reports, users] = await Promise.all([
      Promise.all(syncs.map((s) => this.sessions.getLogChunks(companyId, s.id))),
      wellId ? this.wells.get(companyId, wellId) : Promise.resolve(null),
      wellSession ? this.reports.list(companyId) : Promise.resolve([]),
      wellSession ? this.users.list(companyId) : Promise.resolve([]),
    ])

    const readings = { high: [], low: [] }
    const points = toPoints(syncs).map((point) => {
      const decoded = decodeLogChunks(chunksPerSync[syncs.indexOf(point.sync)])
      // Each point session holds one series; fall back to the point label if a chunk lacks "s".
      const series = point.label === PointLabel.LOW
        ? [...decoded.low, ...decoded.high]
        : [...decoded.high, ...decoded.low]
      ;(point.label === PointLabel.LOW ? readings.low : readings.high).push(...series)
      return { ...point, stats: seriesStats([...series].sort((a, b) => a.t - b.t)) }
    })
    readings.high.sort((a, b) => a.t - b.t)
    readings.low.sort((a, b) => a.t - b.t)

    const userName = new Map(users.map((u) => [u.id, u.name]))
    const linkedReports = reports
      .filter(isActive)
      .filter((r) => r.wellSessionId === wellSession?.id)
      .map((r) => ({ ...r, operatorName: userName.get(r.operatorUid) ?? '—', wellName: well?.name ?? '—' }))
      .sort((a, b) => (toEpochMs(b.reportDate) ?? 0) - (toEpochMs(a.reportDate) ?? 0))

    const [recording] = buildRecordings({ wellSessions: wellSession ? [wellSession] : [], syncSessions: syncs })
    return {
      recording,
      well,
      points,
      readings,
      stats: { high: seriesStats(readings.high), low: seriesStats(readings.low) },
      reports: linkedReports,
    }
  }

  async #load(companyId, recordingId) {
    if (recordingId.startsWith(LEGACY_PREFIX)) {
      const sync = await this.sessions.getSyncSession(companyId, recordingId.slice(LEGACY_PREFIX.length))
      return { wellSession: null, syncs: sync && isActive(sync) ? [sync] : [] }
    }
    const [wellSession, allSyncs] = await Promise.all([
      this.sessions.getWellSession(companyId, recordingId),
      this.sessions.listSyncSessions(companyId),
    ])
    if (wellSession && !isActive(wellSession)) return { wellSession: null, syncs: [] }
    const syncs = allSyncs.filter(isActive).filter((s) => s.wellSessionId === recordingId)
    return { wellSession, syncs }
  }
}

/** CSV = readings of both points; XLSX = "Resumen" + "Lecturas" (+ "Informes" when linked). */
export class ExportSessionUseCase {
  constructor({ getSessionDetail, exporter }) { Object.assign(this, { getSessionDetail, exporter }) }
  async execute(principal, companyId, recordingId, format) {
    const detail = await this.getSessionDetail.execute(principal, companyId, recordingId)
    const readingsTable = buildReadingsTable(detail)
    if (format === 'csv') {
      return { fileName: exportFileName(detail, 'csv'), blob: this.exporter.toCsv(readingsTable) }
    }
    const blob = await this.exporter.toXlsx([
      { name: 'Resumen', ...buildSummaryTable(detail) },
      { name: 'Lecturas', ...readingsTable },
      ...(detail.reports.length ? [{ name: 'Informes', ...buildReportsTable(detail) }] : []),
    ])
    return { fileName: exportFileName(detail, 'xlsx'), blob }
  }
}
