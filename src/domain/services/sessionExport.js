import { formatDateTime, formatDuration, localUtcOffset, slugify } from '../../shared/format.js'
import { POINT_LABELS, WELL_STATUS_LABELS } from '../model/enums.js'
import { deviceLabel } from '../model/recording.js'
import { toEpochMs } from '../model/common.js'

/**
 * Tabular export of one work session, both points merged (same columns as the mobile app's
 * CSV/XLSX; the v2 log format has no per-reading battery/temperature, so those are not exported).
 * Independent of the file format (the SpreadsheetExporter port renders it).
 */
export function buildReadingsTable({ readings }) {
  const tz = localUtcOffset()
  const rows = [
    ...readings.high.map((r) => ({ ...r, point: POINT_LABELS.alta })),
    ...readings.low.map((r) => ({ ...r, point: POINT_LABELS.baja })),
  ]
    .sort((a, b) => a.t - b.t)
    .map((r) => [formatDateTime(r.t), r.t, r.point, r.psi])
  return {
    headers: [`Fecha y hora (${tz})`, 'Timestamp (ms)', 'Punto', 'Presión (psi)'],
    rows,
  }
}

const round3 = (n) => Number(n.toFixed(3))

export function buildSummaryTable({ recording, well, points, reports = [] }) {
  const pointRows = points.flatMap(({ label, sync, stats }) => {
    const name = POINT_LABELS[label] ?? label ?? 'Punto'
    return [
      [`Dispositivo ${name}`, deviceLabel(sync)],
      ...(stats
        ? [
            [`Registros ${name}`, stats.count],
            [`Mín ${name} (psi)`, round3(stats.min)],
            [`Máx ${name} (psi)`, round3(stats.max)],
            [`Promedio ${name} (psi)`, round3(stats.avg)],
          ]
        : [[`Registros ${name}`, 0]]),
    ]
  })
  const duration = recording.start && recording.end ? recording.end - recording.start : null
  return {
    headers: ['Campo', 'Valor'],
    rows: [
      ['Pozo', well?.name ?? '—'],
      ['Ubicación', well?.location || '—'],
      ['Inicio', formatDateTime(recording.start)],
      ['Fin', recording.end ? formatDateTime(recording.end) : 'En curso'],
      ['Duración', duration !== null ? formatDuration(duration) : '—'],
      ['Zona horaria', localUtcOffset()],
      ['Puntos', points.map((p) => POINT_LABELS[p.label] ?? p.label ?? '—').join(' + ')],
      ...pointRows,
      ['Informes del operador', reports.length],
    ],
  }
}

/** Operator reports linked to the session (sheet "Informes"). */
export function buildReportsTable({ reports = [] }) {
  return {
    headers: ['Fecha', 'Operador', 'Estado del pozo', 'Presión TP (psi)', 'Presión TR (psi)', 'Presión anular (psi)', 'Observaciones'],
    rows: reports.map((r) => [
      formatDateTime(toEpochMs(r.reportDate)),
      r.operatorName ?? '—',
      WELL_STATUS_LABELS[r.wellStatus] ?? r.wellStatus ?? '—',
      r.tubingPressurePsi ?? '',
      r.casingPressurePsi ?? '',
      r.annulusPressurePsi ?? '',
      r.observations ?? '',
    ]),
  }
}

/** "integrity_pozo-norte_2026-12-28_1036.xlsx" (same name as the mobile app's exports). */
export function exportFileName({ recording, well }, extension) {
  const stamp = formatDateTime(recording.start).slice(0, 16).replace(' ', '_').replace(':', '')
  return `integrity_${slugify(well?.name)}_${stamp}.${extension}`
}
