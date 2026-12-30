import { useNavigate } from 'react-router-dom'
import { deviceLabel } from '../../../domain/model/recording.js'
import { formatDateTime, formatDuration, formatNumber } from '../../../shared/format.js'
import { DataTable } from '../../components/Table.jsx'
import { PointBadge, SessionStatusBadge } from '../../components/Badge.jsx'

/**
 * Work sessions table (Sessions page and Well detail): one row per visit to a well,
 * with the points recorded in it (Alta / Baja) and their dataloggers.
 */
export function SessionsTable({ sessions, wellNames, showWell = true }) {
  const navigate = useNavigate()
  const columns = [
    { key: 'start', header: 'Inicio', render: (r) => formatDateTime(r.start) },
    ...(showWell ? [{ key: 'well', header: 'Pozo', render: (r) => wellNames?.get(r.wellId) ?? '—' }] : []),
    {
      key: 'points',
      header: 'Puntos',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.points.map((p) => <PointBadge key={p.sync.id} label={p.label} />)}
        </div>
      ),
    },
    {
      key: 'devices',
      header: 'Dataloggers',
      render: (r) => r.points.map((p) => deviceLabel(p.sync)).join(' · '),
    },
    { key: 'duration', header: 'Duración', render: (r) => (r.start && r.end ? formatDuration(r.end - r.start) : '—') },
    { key: 'records', header: 'Lecturas', render: (r) => formatNumber(r.totalRecords, 0) },
    { key: 'status', header: 'Estado', render: (r) => <SessionStatusBadge status={r.status} /> },
  ]
  return (
    <DataTable
      rows={sessions}
      columns={columns}
      onRowClick={(r) => navigate(`/sessions/${encodeURIComponent(r.id)}`)}
      empty="No hay sesiones sincronizadas"
    />
  )
}
