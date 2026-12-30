import { describe, expect, it } from 'vitest'
import { buildRecordings } from '../model/recording.js'
import { GetSessionDetailUseCase, ListRecordingsUseCase } from './sessions.js'
import { buildSummaryTable, exportFileName } from '../services/sessionExport.js'
import { MemoryCollection, admin } from '../testing/fakes.js'

const T0 = Date.UTC(2026, 11, 30, 18, 35, 0)
const min = 60_000

const wellSession = { id: 'ws1', wellId: 'w1', startedAt: T0, endedAt: T0 + 5 * min, status: 'DONE' }
const syncA = { id: 'sa', wellId: 'w1', wellSessionId: 'ws1', pointLabel: 'alta', deviceName: 'PSI_INTGA006', totalRecords: 31, startTime: T0 + min }
const syncB = { id: 'sb', wellId: 'w1', wellSessionId: 'ws1', pointLabel: 'baja', deviceName: 'DVBE-001', totalRecords: 40, startTime: T0 + min }
const legacy = { id: 'old', wellId: 'w1', pointLabel: 'alta', totalRecords: 5, startTime: T0 - 60 * min, endTime: T0 - 50 * min }

class FakeSessions {
  constructor({ wellSessions, syncSessions, chunks }) { Object.assign(this, { wellSessions, syncSessions, chunks }) }
  async listWellSessions() { return this.wellSessions }
  async listSyncSessions() { return this.syncSessions }
  async getWellSession(_c, id) { return this.wellSessions.find((w) => w.id === id) ?? null }
  async getSyncSession(_c, id) { return this.syncSessions.find((s) => s.id === id) ?? null }
  async getLogChunks(_c, id) { return this.chunks[id] ?? {} }
}

const principal = admin('c1')
const sessions = new FakeSessions({
  wellSessions: [wellSession],
  syncSessions: [syncB, syncA, legacy],
  chunks: {
    sa: { 0: { s: 'H', t: [T0 + min, T0 + 2 * min], p: [6830.5, 6840.1] } },
    sb: { 0: { s: 'L', t: [T0 + min, T0 + 2 * min, T0 + 3 * min], p: [1500, 1502, 1498] } },
  },
})

describe('work sessions (alta + baja)', () => {
  it('groups both points of a work session and keeps legacy points apart', () => {
    const recs = buildRecordings({ wellSessions: [wellSession], syncSessions: [syncB, syncA, legacy] })
    expect(recs.map((r) => r.id)).toEqual(['ws1', 'sync:old'])
    expect(recs[0].points.map((p) => p.label)).toEqual(['alta', 'baja'])
    expect(recs[0].totalRecords).toBe(71)
    expect(recs[0].end).toBe(T0 + 5 * min)
  })

  it('hides deleted work sessions and point recordings', () => {
    const recs = buildRecordings({
      wellSessions: [{ ...wellSession, deletedAt: 1 }],
      syncSessions: [syncA, { ...legacy, deletedAt: 1 }],
    })
    expect(recs).toEqual([])
  })

  it('lists work sessions filtered by well', async () => {
    const uc = new ListRecordingsUseCase({ sessions })
    expect((await uc.execute(principal, 'c1', { wellId: 'w1' })).length).toBe(2)
    expect((await uc.execute(principal, 'c1', { wellId: 'other' })).length).toBe(0)
  })

  it('detail merges readings per point and links operator reports', async () => {
    const uc = new GetSessionDetailUseCase({
      sessions,
      wells: new MemoryCollection([{ id: 'w1', name: 'Pozo Norte' }]),
      reports: new MemoryCollection([
        { id: 'r1', wellSessionId: 'ws1', operatorUid: 'u1', reportDate: T0 },
        { id: 'r2', wellSessionId: 'other', operatorUid: 'u1', reportDate: T0 },
      ]),
      users: new MemoryCollection([{ id: 'u1', name: 'Ana' }]),
    })
    const d = await uc.execute(principal, 'c1', 'ws1')
    expect(d.points.map((p) => [p.label, p.stats.count])).toEqual([['alta', 2], ['baja', 3]])
    expect(d.readings.high.length).toBe(2)
    expect(d.readings.low.length).toBe(3)
    expect(d.reports.map((r) => [r.id, r.operatorName])).toEqual([['r1', 'Ana']])

    const summary = Object.fromEntries(buildSummaryTable(d).rows)
    expect(summary['Puntos']).toBe('Alta + Baja')
    expect(summary['Dispositivo Baja']).toBe('DVBE-001')
    expect(summary['Registros Baja']).toBe(3)
    expect(exportFileName(d, 'xlsx')).toMatch(/^integrity_pozo-norte_\d{4}-\d{2}-\d{2}_\d{4}\.xlsx$/)
  })

  it('opens a legacy point recording on its own', async () => {
    const uc = new GetSessionDetailUseCase({
      sessions, wells: new MemoryCollection([]), reports: new MemoryCollection([]), users: new MemoryCollection([]),
    })
    const d = await uc.execute(principal, 'c1', 'sync:old')
    expect(d.points.map((p) => p.label)).toEqual(['alta'])
    expect(d.reports).toEqual([])
  })
})
