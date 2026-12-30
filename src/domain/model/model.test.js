import { describe, expect, it } from 'vitest'
import { ValidationError } from '../errors.js'
import { buildThreshold, thresholdScopeKey } from './threshold.js'
import { buildWell } from './well.js'
import { decodeLogChunks, seriesStats } from './session.js'
import { toEpochMs } from './common.js'
import { sequentialIds } from '../testing/fakes.js'

const ctx = { id: 't1', companyId: 'c1', now: 1000 }

describe('buildThreshold', () => {
  it('requires at least one limit', () => {
    expect(() => buildThreshold({}, ctx)).toThrow(ValidationError)
  })
  it('rejects min >= max', () => {
    expect(() => buildThreshold({ minPsi: '10', maxPsi: '5' }, ctx)).toThrow(/menor/)
  })
  it('rejects a point without a well', () => {
    expect(() => buildThreshold({ pointLabel: 'alta', maxPsi: 5 }, ctx)).toThrow(/pozo/)
  })
  it('accepts 0 psi and comma decimals', () => {
    const t = buildThreshold({ wellId: 'w1', pointLabel: 'baja', minPsi: '0', maxPsi: '12,5' }, ctx)
    expect(t.minPsi).toBe(0)
    expect(t.maxPsi).toBe(12.5)
    expect(thresholdScopeKey(t)).toBe('w1|baja')
  })
})

describe('buildWell', () => {
  it('always has the alta and baja points', () => {
    const w = buildWell({ name: 'Pozo 1' }, { ...ctx, newId: sequentialIds().newId })
    expect(w.points.map((p) => p.label).sort()).toEqual(['alta', 'baja'])
    expect(w.latitude).toBeNull()
  })
  it('keeps existing point ids when editing', () => {
    const existing = { id: 'w1', companyId: 'c1', createdAt: 1, points: [{ id: 'p-a', label: 'alta' }, { id: 'p-b', label: 'baja' }] }
    const w = buildWell({ name: 'Nuevo nombre' }, { ...ctx, newId: () => 'x', existing })
    expect(w.id).toBe('w1')
    expect(w.points.map((p) => p.id)).toEqual(['p-a', 'p-b'])
  })
  it('requires both coordinates or none', () => {
    expect(() => buildWell({ name: 'P', latitude: '4.6' }, { ...ctx, newId: () => 'x' })).toThrow(ValidationError)
  })
})

describe('pressure logs', () => {
  it('converts firmware seconds to ms', () => {
    expect(toEpochMs(1_766_000_000)).toBe(1_766_000_000_000)
    expect(toEpochMs(1_766_000_000_000)).toBe(1_766_000_000_000)
  })
  it('decodes chunks by series, sorted, with -1 as null', () => {
    const chunks = {
      1: { s: 'H', t: [30, 10], p: [3, 1], b: [-1, 90], c: [-1, -1] },
      0: { s: 'L', t: [20], p: [2], b: [80], c: [25] },
    }
    const { high, low } = decodeLogChunks(chunks)
    expect(high.map((r) => r.psi)).toEqual([1, 3])
    expect(high[0].battery).toBe(90)
    expect(high[1].battery).toBeNull()
    expect(low[0]).toEqual({ t: 20_000, psi: 2, battery: 80, temp: 25 })
    expect(seriesStats(high)).toMatchObject({ count: 2, min: 1, max: 3, avg: 2 })
  })
})
