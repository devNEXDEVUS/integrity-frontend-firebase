import { Suspense, lazy } from 'react'
import { Link, useParams } from 'react-router-dom'
import { POINT_LABELS } from '../../../domain/model/enums.js'
import { deviceLabel } from '../../../domain/model/recording.js'
import { formatDateTime, formatDuration, formatNumber, localUtcOffset } from '../../../shared/format.js'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useAction } from '../../hooks/useAction.js'
import { Button } from '../../components/Button.jsx'
import { PointBadge, SessionStatusBadge } from '../../components/Badge.jsx'
import { EmptyState, ErrorState, PageLoader } from '../../components/Feedback.jsx'
import { Card, DetailList, PageHeader } from '../../components/Layout.jsx'
import { downloadBlob } from '../../utils/download.js'
import { ReportsTable } from '../reports/ReportsTable.jsx'

const PressureChart = lazy(() => import('../../components/PressureChart.jsx'))

const ACCENT = { alta: 'border-t-emerald-600', baja: 'border-t-blue-600' }

/** One measurement point of the session: its datalogger and the pressure summary. */
function PointCard({ point }) {
  const { label, sync, stats } = point
  const span = stats ? `${formatDateTime(stats.from).slice(11)} → ${formatDateTime(stats.to).slice(11)}` : '—'
  return (
    <section className={`rounded-xl border border-slate-200 border-t-4 bg-white p-5 shadow-sm ${ACCENT[label] ?? 'border-t-slate-400'}`}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="font-semibold text-slate-800">Punto {POINT_LABELS[label] ?? label ?? '—'}</h2>
        <PointBadge label={label} />
      </div>
      {stats ? (
        <div className="mb-4 grid grid-cols-3 gap-3 text-center">
          {[['Mín', stats.min], ['Promedio', stats.avg], ['Máx', stats.max]].map(([name, value]) => (
            <div key={name} className="rounded-lg bg-slate-50 px-2 py-3">
              <p className="text-xs text-slate-500">{name} (psi)</p>
              <p className="mt-0.5 text-lg font-semibold text-slate-900">{formatNumber(value)}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="mb-4 text-sm text-slate-500">Sin lecturas sincronizadas para este punto.</p>
      )}
      <DetailList
        items={[
          ['Datalogger', deviceLabel(sync)],
          ['MAC / Serie', sync.deviceMac || sync.deviceSerial || '—'],
          ['Lecturas', formatNumber(stats?.count ?? 0, 0)],
          ['Rango', span],
        ]}
      />
    </section>
  )
}

export default function SessionDetailPage() {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const { sessionId } = useParams()
  const { run, pending } = useAction()
  const { data, error, loading, reload } = useAsync(
    () => uc.sessions.detail.execute(principal, companyId, sessionId),
    [companyId, sessionId],
  )

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading && !data) return <PageLoader label="Cargando lecturas…" />
  const { recording, well, points, readings, reports } = data
  const total = readings.high.length + readings.low.length
  const duration = recording.start && recording.end ? recording.end - recording.start : null

  const exportAs = (format) =>
    run(
      async () => {
        const file = await uc.sessions.export.execute(principal, companyId, sessionId, format)
        downloadBlob(file.blob, file.fileName)
        return file
      },
      { success: (f) => `Descargado ${f.fileName}` },
    )

  return (
    <div>
      <PageHeader
        title={`Sesión · ${well?.name ?? 'Pozo'}`}
        subtitle={`${formatDateTime(recording.start)} · ${points.map((p) => POINT_LABELS[p.label] ?? p.label).join(' + ')}`}
        actions={
          <>
            <Button variant="secondary" disabled={!total} loading={pending} onClick={() => exportAs('csv')}>Exportar CSV</Button>
            <Button disabled={!total} loading={pending} onClick={() => exportAs('xlsx')}>Exportar Excel</Button>
          </>
        }
      />

      <Card title="Sesión de trabajo" className="mb-6" actions={<SessionStatusBadge status={recording.status} />}>
        <DetailList
          items={[
            [
              'Pozo',
              well ? (
                <Link key="w" className="text-brand-700 hover:underline" to={`/wells/${well.id}`}>{well.name}</Link>
              ) : '—',
            ],
            ['Ubicación', well?.location || '—'],
            ['Inicio', formatDateTime(recording.start)],
            ['Fin', recording.end ? formatDateTime(recording.end) : 'En curso'],
            ['Duración', duration !== null ? formatDuration(duration) : '—'],
            ['Zona horaria', localUtcOffset()],
            ['Lecturas totales', formatNumber(total, 0)],
            ['Informes del operador', reports.length],
          ]}
        />
      </Card>

      <div className={`mb-6 grid gap-6 ${points.length > 1 ? 'lg:grid-cols-2' : ''}`}>
        {points.map((p) => <PointCard key={p.sync.id} point={p} />)}
      </div>

      {total === 0 ? (
        <EmptyState
          title="Esta sesión no tiene lecturas"
          description="Puede que la descarga del datalogger aún no se haya sincronizado desde la app."
        />
      ) : (
        <Card title="Presión en el tiempo · alta y baja" className="mb-6">
          <Suspense fallback={<PageLoader label="Cargando gráfica…" />}>
            <PressureChart high={readings.high} low={readings.low} />
          </Suspense>
        </Card>
      )}

      <Card title="Informes del operador" bodyClassName="p-0">
        <ReportsTable reports={reports} showWell={false} />
      </Card>
    </div>
  )
}
