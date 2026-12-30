import { isActive, toEpochMs } from '../model/common.js'
import { Role } from '../model/enums.js'
import { buildRecordings } from '../model/recording.js'

const DAY_MS = 24 * 60 * 60 * 1000

/** Pure aggregation for the dashboard (inputs are the raw lists of one company). */
export function summarizeCompany({ wells, users, syncSessions, wellSessions = [], devices, reports, now }) {
  const activeWells = wells.filter(isActive)
  const wellName = new Map(wells.map((w) => [w.id, w.name]))
  const activeUsers = users.filter(isActive)
  const weekAgo = now - 7 * DAY_MS
  const sessions = syncSessions.filter(isActive)
  const sessionTime = (s) => toEpochMs(s.startTime) ?? toEpochMs(s.syncAt) ?? 0
  // Work sessions (alta + baja together), like the app shows them.
  const recordings = buildRecordings({ wellSessions, syncSessions })
  const lastWeek = recordings.filter((r) => (r.start ?? 0) >= weekAgo)

  const lastSeenByDevice = new Map()
  for (const s of sessions) {
    const key = s.deviceSerial || s.deviceMac || s.deviceId
    if (!key) continue
    const t = sessionTime(s)
    const prev = lastSeenByDevice.get(key)
    if (!prev || t > prev.t) lastSeenByDevice.set(key, { t, name: s.deviceName || key, wellId: s.wellId })
  }

  return {
    wellCount: activeWells.length,
    mapWells: activeWells
      .filter((w) => w.latitude !== null && w.longitude !== null)
      .map((w) => ({ id: w.id, name: w.name, latitude: w.latitude, longitude: w.longitude })),
    userCount: activeUsers.length,
    usersByRole: Object.values(Role).map((role) => ({ role, count: activeUsers.filter((u) => u.role === role).length })),
    sessionsLastWeek: lastWeek.length,
    recordsLastWeek: lastWeek.reduce((acc, r) => acc + r.totalRecords, 0),
    reportsLastWeek: reports.filter(isActive).filter((r) => (toEpochMs(r.reportDate) ?? 0) >= weekAgo).length,
    recentSessions: recordings
      .slice(0, 8)
      .map((r) => ({ ...r, wellName: wellName.get(r.wellId) ?? '—', time: r.start })),
    devices: [...lastSeenByDevice.entries()]
      .map(([key, v]) => ({ key, name: v.name, lastSeen: v.t, wellName: wellName.get(v.wellId) ?? '—' }))
      .sort((a, b) => b.lastSeen - a.lastSeen),
    registeredDevices: devices.filter(isActive).length,
  }
}
