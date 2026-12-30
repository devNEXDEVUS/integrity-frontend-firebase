import { toEpochMs } from './common.js'

/**
 * Recording data written by the app:
 *  - wellSession: a work session at a well (ACTIVE/DONE)
 *  - syncSession: one point (alta/baja) recorded by one datalogger inside it
 *  - pressure log chunks: /pressureLogs/{cid}/{syncSessionId}/{n} = {s:"H"|"L", t:[], p:[], b:[], c:[]}
 *    (b = battery %, c = temperature; -1 means "no value")
 */
export const Series = Object.freeze({ HIGH: 'H', LOW: 'L' })
const NULL_SENTINEL = -1

const asArray = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : [])
const fromSentinel = (v) => {
  const n = Number(v)
  return v === undefined || v === null || !Number.isFinite(n) || n === NULL_SENTINEL ? null : n
}

/**
 * @typedef {{t:number, psi:number, battery:number|null, temp:number|null}} Reading  (t = epoch ms)
 * @returns {{high: Reading[], low: Reading[]}} sorted by time
 */
export function decodeLogChunks(chunks) {
  const list = Array.isArray(chunks)
    ? chunks
    : Object.keys(chunks ?? {})
        .sort((a, b) => Number(a) - Number(b))
        .map((k) => chunks[k])
  const high = []
  const low = []
  for (const chunk of list) {
    if (!chunk) continue
    const t = asArray(chunk.t)
    const p = asArray(chunk.p)
    const b = asArray(chunk.b)
    const c = asArray(chunk.c)
    const target = chunk.s === Series.LOW ? low : high
    for (let i = 0; i < t.length; i++) {
      const time = toEpochMs(t[i])
      const psi = Number(p[i])
      if (time === null || !Number.isFinite(psi)) continue
      target.push({ t: time, psi, battery: fromSentinel(b[i]), temp: fromSentinel(c[i]) })
    }
  }
  high.sort((x, y) => x.t - y.t)
  low.sort((x, y) => x.t - y.t)
  return { high, low }
}

/** min / max / average of a series, or null when empty. */
export function seriesStats(readings) {
  if (!readings.length) return null
  let min = Infinity
  let max = -Infinity
  let sum = 0
  for (const r of readings) {
    if (r.psi < min) min = r.psi
    if (r.psi > max) max = r.psi
    sum += r.psi
  }
  return { count: readings.length, min, max, avg: sum / readings.length, from: readings[0].t, to: readings.at(-1).t }
}

/** Duration in ms between two timestamps (either unit), or null. */
export function durationMs(start, end) {
  const a = toEpochMs(start)
  const b = toEpochMs(end)
  return a !== null && b !== null && b >= a ? b - a : null
}
