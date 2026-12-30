import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDateTime, formatNumber } from '../../shared/format.js'

/** Keeps at most ~maxPoints, preserving the min and max of each bucket (spikes stay visible). */
function downsample(readings, maxPoints = 2000) {
  if (readings.length <= maxPoints) return readings
  const bucketSize = Math.ceil(readings.length / (maxPoints / 2))
  const out = []
  for (let i = 0; i < readings.length; i += bucketSize) {
    const bucket = readings.slice(i, i + bucketSize)
    let min = bucket[0]
    let max = bucket[0]
    for (const r of bucket) {
      if (r.psi < min.psi) min = r
      if (r.psi > max.psi) max = r
    }
    out.push(...(min.t <= max.t ? [min, max] : [max, min]))
  }
  return out
}

/** ~6 evenly spaced time ticks; seconds are shown when the span is under 10 minutes. */
function timeAxis(series) {
  const times = series.flatMap((s) => [s.data[0]?.t, s.data.at(-1)?.t]).filter((t) => t !== undefined)
  if (!times.length) return { ticks: [], format: (t) => formatDateTime(t).slice(11, 16) }
  const min = Math.min(...times)
  const max = Math.max(...times)
  const count = max > min ? 6 : 1
  const ticks = Array.from({ length: count }, (_, i) => Math.round(min + ((max - min) * i) / Math.max(count - 1, 1)))
  const withSeconds = max - min < 10 * 60_000
  return { ticks, format: (t) => formatDateTime(t).slice(11, withSeconds ? 19 : 16) }
}

/**
 * Pressure over time for the high (alta) and low (baja) series. Each series gets its own Y axis
 * (alta left, baja right) fitted to its data: both points usually differ by thousands of psi,
 * so a shared axis starting at 0 would flatten them.
 */
export default function PressureChart({ high = [], low = [], height = 360 }) {
  const series = [
    { key: 'alta', name: 'Alta', color: '#059669', data: downsample(high) },
    { key: 'baja', name: 'Baja', color: '#2563eb', data: downsample(low) },
  ].filter((s) => s.data.length > 0)
  const axis = timeAxis(series)

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} ticks={axis.ticks} tickFormatter={axis.format} fontSize={12} allowDuplicatedCategory={false} />
          {series.map((s, i) => (
            <YAxis
              key={s.key}
              yAxisId={s.key}
              orientation={i === 0 ? 'left' : 'right'}
              dataKey="psi"
              domain={['auto', 'auto']}
              fontSize={12}
              width={70}
              stroke={s.color}
              tickFormatter={(v) => formatNumber(v, 1)}
              label={{ value: `${s.name} (psi)`, angle: i === 0 ? -90 : 90, position: i === 0 ? 'insideLeft' : 'insideRight', fontSize: 12, fill: s.color }}
            />
          ))}
          <Tooltip labelFormatter={(t) => formatDateTime(t)} formatter={(v, name) => [`${formatNumber(v, 2)} psi`, name]} />
          <Legend />
          {series.map((s) => (
            <Line key={s.key} yAxisId={s.key} data={s.data} dataKey="psi" name={s.name} stroke={s.color} dot={false} strokeWidth={1.5} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
