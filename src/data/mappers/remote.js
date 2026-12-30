/**
 * Realtime Database <-> domain objects. Keys are identical to the mobile app's
 * RemoteMappers.kt — changing one side requires changing the other.
 */
const str = (v) => (typeof v === 'string' ? v : null)
const num = (v) => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
const bool = (v) => v === true

/** RTDB rejects `undefined`; nulls are fine (they are simply not stored). */
const clean = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v === undefined ? null : v]))

const base = (r) => ({ id: str(r.id), createdAt: num(r.createdAt), updatedAt: num(r.updatedAt), deletedAt: num(r.deletedAt) })

export const companyMapper = {
  fromRemote: (r, id) => ({ ...base(r), id: str(r.id) ?? id, name: str(r.name) ?? '(sin nombre)', rut: str(r.rut), phone: str(r.phone) }),
  toRemote: (c) => clean({ id: c.id, name: c.name, rut: c.rut, phone: c.phone, createdAt: c.createdAt, updatedAt: c.updatedAt, deletedAt: c.deletedAt }),
}

export const userMapper = {
  fromRemote: (r, id) => ({ ...base(r), id: str(r.id) ?? id, name: str(r.name) ?? '', email: str(r.email) ?? '', role: str(r.role), companyId: str(r.companyId) }),
  toRemote: (u) => clean({ id: u.id, name: u.name, email: u.email, role: u.role, companyId: u.companyId, createdAt: u.createdAt, updatedAt: u.updatedAt, deletedAt: u.deletedAt }),
}

const asList = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : [])

export const wellMapper = {
  fromRemote: (r, id) => ({
    ...base(r),
    id: str(r.id) ?? id,
    name: str(r.name) ?? '(sin nombre)',
    location: str(r.location),
    latitude: num(r.latitude),
    longitude: num(r.longitude),
    companyId: str(r.companyId),
    points: asList(r.points).filter(Boolean).map((p) => ({ id: str(p.id), label: str(p.label), description: str(p.description) })),
  }),
  toRemote: (w) => clean({
    id: w.id, name: w.name, location: w.location, latitude: w.latitude, longitude: w.longitude,
    companyId: w.companyId, createdAt: w.createdAt, updatedAt: w.updatedAt, deletedAt: w.deletedAt,
    points: w.points.map((p) => clean({ id: p.id, label: p.label, description: p.description })),
  }),
}

export const assignmentMapper = {
  fromRemote: (r, id) => ({ ...base(r), id: str(r.id) ?? id, companyId: str(r.companyId), wellId: str(r.wellId), userId: str(r.userId) }),
  toRemote: (a) => clean({ id: a.id, companyId: a.companyId, wellId: a.wellId, userId: a.userId, createdAt: a.createdAt, updatedAt: a.updatedAt, deletedAt: a.deletedAt }),
}

export const thresholdMapper = {
  fromRemote: (r, id) => ({
    ...base(r), id: str(r.id) ?? id, companyId: str(r.companyId), wellId: str(r.wellId), pointLabel: str(r.pointLabel),
    minPsi: num(r.minPsi), maxPsi: num(r.maxPsi), maxRatePsiPerMin: num(r.maxRatePsiPerMin), enabled: r.enabled !== false,
  }),
  toRemote: (t) => clean({
    id: t.id, companyId: t.companyId, wellId: t.wellId, pointLabel: t.pointLabel, minPsi: t.minPsi, maxPsi: t.maxPsi,
    maxRatePsiPerMin: t.maxRatePsiPerMin, enabled: t.enabled, createdAt: t.createdAt, updatedAt: t.updatedAt, deletedAt: t.deletedAt,
  }),
}

export const syncSessionMapper = {
  fromRemote: (r, id) => ({
    id: str(r.id) ?? id, deviceId: str(r.deviceId), syncAt: num(r.syncAt), startTime: num(r.startTime), endTime: num(r.endTime),
    totalRecords: num(r.totalRecords), status: str(r.status), wellId: str(r.wellId), pointLabel: str(r.pointLabel),
    deviceMac: str(r.deviceMac), deviceName: str(r.deviceName), deviceSerial: str(r.deviceSerial),
    wellSessionId: str(r.wellSessionId), updatedAt: num(r.updatedAt), deletedAt: num(r.deletedAt),
    logCount: num(r.logCount), chunkCount: num(r.chunkCount),
  }),
}

export const wellSessionMapper = {
  fromRemote: (r, id) => ({
    id: str(r.id) ?? id, wellId: str(r.wellId), startedAt: num(r.startedAt), endedAt: num(r.endedAt),
    status: str(r.status), updatedAt: num(r.updatedAt), deletedAt: num(r.deletedAt),
  }),
}

export const reportMapper = {
  fromRemote: (r, id) => ({
    ...base(r), id: str(r.id) ?? id, companyId: str(r.companyId), wellId: str(r.wellId), wellSessionId: str(r.wellSessionId),
    operatorUid: str(r.operatorUid), reportDate: num(r.reportDate), shiftStart: num(r.shiftStart), shiftEnd: num(r.shiftEnd),
    wellStatus: str(r.wellStatus), tubingPressurePsi: num(r.tubingPressurePsi), casingPressurePsi: num(r.casingPressurePsi),
    annulusPressurePsi: num(r.annulusPressurePsi), chokeSize: str(r.chokeSize), wellheadTempC: num(r.wellheadTempC),
    weather: str(r.weather), valvesState: str(r.valvesState), leakDetected: bool(r.leakDetected),
    thresholdExceeded: bool(r.thresholdExceeded), actionTaken: str(r.actionTaken), incidents: str(r.incidents),
    observations: str(r.observations), extraFieldsJson: str(r.extraFieldsJson),
  }),
}

export const deviceMapper = {
  fromRemote: (r, id) => ({
    ...base(r), id: str(r.id) ?? id, serialNumber: str(r.serialNumber), name: str(r.name), companyId: str(r.companyId),
    assignedWellId: str(r.assignedWellId), operatorId: str(r.operatorId),
  }),
}
