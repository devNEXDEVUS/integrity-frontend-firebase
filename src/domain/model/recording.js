import { isActive, toEpochMs } from './common.js'
import { PointLabel, WellSessionStatus } from './enums.js'

/**
 * A recording = one work session at a well, as the operator sees it in the app:
 * a wellSession with its point recordings (syncSessions: alta / baja) inside.
 *
 * Point recordings without a wellSessionId (older app versions) become a recording of their own,
 * with id `sync:<syncSessionId>` so the detail page can still open them.
 *
 * @typedef {{label: string, sync: object}} RecordingPoint
 * @typedef {{
 *   id: string, wellSessionId: string|null, wellId: string|null,
 *   start: number|null, end: number|null, status: string|null,
 *   points: RecordingPoint[], totalRecords: number
 * }} Recording
 */
export const LEGACY_PREFIX = 'sync:'

const POINT_ORDER = { [PointLabel.HIGH]: 0, [PointLabel.LOW]: 1 }
const syncStart = (s) => toEpochMs(s.startTime) ?? toEpochMs(s.syncAt)
const records = (s) => Number(s.totalRecords) || Number(s.logCount) || 0
const minOf = (xs) => (xs.length ? Math.min(...xs) : null)
const maxOf = (xs) => (xs.length ? Math.max(...xs) : null)

export function toPoints(syncs) {
  return syncs
    .map((sync) => ({ label: sync.pointLabel ?? null, sync }))
    .sort((a, b) => (POINT_ORDER[a.label] ?? 9) - (POINT_ORDER[b.label] ?? 9))
}

function makeRecording({ id, wellSession, syncs }) {
  const starts = syncs.map(syncStart).filter((t) => t !== null)
  const ends = syncs.map((s) => toEpochMs(s.endTime)).filter((t) => t !== null)
  return Object.freeze({
    id,
    wellSessionId: wellSession?.id ?? syncs[0]?.wellSessionId ?? null,
    wellId: wellSession?.wellId ?? syncs[0]?.wellId ?? null,
    start: toEpochMs(wellSession?.startedAt) ?? minOf(starts),
    end: toEpochMs(wellSession?.endedAt) ?? (wellSession ? null : maxOf(ends)),
    status: wellSession?.status ?? (wellSession ? null : WellSessionStatus.DONE),
    points: toPoints(syncs),
    totalRecords: syncs.reduce((acc, s) => acc + records(s), 0),
  })
}

/**
 * Groups point recordings into work sessions, newest first.
 * Work sessions without any point recording (nothing was captured) are left out.
 * @returns {Recording[]}
 */
export function buildRecordings({ wellSessions = [], syncSessions = [] }) {
  const activeSyncs = syncSessions.filter(isActive)
  const byWellSession = new Map()
  const legacy = []
  for (const s of activeSyncs) {
    if (!s.wellSessionId) { legacy.push(s); continue }
    if (!byWellSession.has(s.wellSessionId)) byWellSession.set(s.wellSessionId, [])
    byWellSession.get(s.wellSessionId).push(s)
  }
  const sessionsById = new Map(wellSessions.map((w) => [w.id, w]))
  const out = []
  for (const [wellSessionId, syncs] of byWellSession) {
    const wellSession = sessionsById.get(wellSessionId) ?? null
    if (wellSession && !isActive(wellSession)) continue
    out.push(makeRecording({ id: wellSessionId, wellSession, syncs }))
  }
  for (const s of legacy) out.push(makeRecording({ id: `${LEGACY_PREFIX}${s.id}`, wellSession: null, syncs: [s] }))
  return out.sort((a, b) => (b.start ?? 0) - (a.start ?? 0))
}

/** Device label of a point recording: name, else serial, else MAC. */
export const deviceLabel = (sync) => sync?.deviceName || sync?.deviceSerial || sync?.deviceMac || '—'
