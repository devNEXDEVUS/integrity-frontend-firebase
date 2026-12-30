import { Suspense, lazy } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ROLE_LABELS } from '../../../domain/model/enums.js'
import { formatDateTime, formatNumber } from '../../../shared/format.js'
import { useCompany, useScope, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { ErrorState, PageLoader } from '../../components/Feedback.jsx'
import { Card, PageHeader, StatCard } from '../../components/Layout.jsx'
import { DataTable } from '../../components/Table.jsx'
import { PointBadge } from '../../components/Badge.jsx'

const WellMap = lazy(() => import('../../components/WellMap.jsx'))

export default function DashboardPage() {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const { company } = useCompany()
  const navigate = useNavigate()
  const { data, error, loading, reload } = useAsync(() => uc.dashboard.get.execute(principal, companyId), [companyId])

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading && !data) return <PageLoader />

  return (
    <div>
      <PageHeader title="Tablero" subtitle={company?.name} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Pozos activos" value={data.wellCount} />
        <StatCard label="Usuarios" value={data.userCount} hint={data.usersByRole.map((r) => `${ROLE_LABELS[r.role]}: ${r.count}`).join(' · ')} />
        <StatCard label="Sesiones (7 días)" value={data.sessionsLastWeek} />
        <StatCard label="Registros (7 días)" value={formatNumber(data.recordsLastWeek, 0)} />
        <StatCard label="Informes (7 días)" value={data.reportsLastWeek} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Últimas sesiones" actions={<Link className="text-sm text-brand-700 hover:underline" to="/sessions">Ver todas</Link>} bodyClassName="p-0">
          <DataTable
            rows={data.recentSessions}
            onRowClick={(s) => navigate(`/sessions/${encodeURIComponent(s.id)}`)}
            empty="Aún no hay sesiones sincronizadas desde la app"
            columns={[
              { key: 'time', header: 'Inicio', render: (s) => formatDateTime(s.time) },
              { key: 'wellName', header: 'Pozo' },
              {
                key: 'points',
                header: 'Puntos',
                render: (s) => (
                  <div className="flex flex-wrap gap-1">
                    {s.points.map((p) => <PointBadge key={p.sync.id} label={p.label} />)}
                  </div>
                ),
              },
              { key: 'records', header: 'Lecturas', render: (s) => formatNumber(s.totalRecords, 0) },
            ]}
          />
        </Card>
        <Card title="Dataloggers (por última sesión)" bodyClassName="p-0">
          <DataTable
            rows={data.devices}
            rowKey={(d) => d.key}
            empty="Sin dataloggers registrados en sesiones"
            columns={[
              { key: 'name', header: 'Dispositivo' },
              { key: 'wellName', header: 'Último pozo' },
              { key: 'lastSeen', header: 'Última sesión', render: (d) => formatDateTime(d.lastSeen) },
            ]}
          />
        </Card>
      </div>

      {data.mapWells.length > 0 && (
        <Card title="Mapa de pozos" className="mt-6">
          <Suspense fallback={<PageLoader label="Cargando mapa…" />}>
            <WellMap wells={data.mapWells} height={380} onWellClick={(w) => navigate(`/wells/${w.id}`)} />
          </Suspense>
        </Card>
      )}
    </div>
  )
}
