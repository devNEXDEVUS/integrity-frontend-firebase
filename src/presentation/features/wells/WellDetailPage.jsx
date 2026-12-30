import { Suspense, lazy, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { POINT_LABELS } from '../../../domain/model/enums.js'
import { can } from '../../../domain/policies/permissions.js'
import { formatDate, formatNumber } from '../../../shared/format.js'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useAction } from '../../hooks/useAction.js'
import { Button } from '../../components/Button.jsx'
import { ErrorState, PageLoader } from '../../components/Feedback.jsx'
import { Card, DetailList, PageHeader } from '../../components/Layout.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import { SessionsTable } from '../sessions/SessionsTable.jsx'
import { ReportsTable } from '../reports/ReportsTable.jsx'
import { WellAssignments } from './WellAssignments.jsx'

const WellMap = lazy(() => import('../../components/WellMap.jsx'))

const TABS = [
  { key: 'sessions', label: 'Sesiones' },
  { key: 'reports', label: 'Informes' },
  { key: 'assignments', label: 'Operadores asignados' },
]

export default function WellDetailPage() {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const { wellId } = useParams()
  const navigate = useNavigate()
  const [tab, setTab] = useState('sessions')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { run, pending } = useAction()
  const { data, error, loading, reload } = useAsync(async () => {
    const [well, sessions, reports] = await Promise.all([
      uc.wells.get.execute(principal, companyId, wellId),
      uc.sessions.list.execute(principal, companyId, { wellId }),
      uc.reports.list.execute(principal, companyId, { wellId }),
    ])
    return { well, sessions, reports }
  }, [companyId, wellId])

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading && !data) return <PageLoader />
  const { well, sessions, reports } = data
  const hasCoords = well.latitude !== null && well.longitude !== null

  return (
    <div>
      <PageHeader
        title={well.name}
        subtitle={well.location}
        actions={
          <>
            {can.writeFieldData(principal, companyId) && (
              <Button variant="secondary" onClick={() => navigate(`/wells/${well.id}/edit`)}>Editar</Button>
            )}
            {can.manageCompany(principal, companyId) && (
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>Eliminar</Button>
            )}
          </>
        }
      />
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card title="Información">
          <DetailList
            items={[
              ['Coordenadas', hasCoords ? `${formatNumber(well.latitude, 6)}, ${formatNumber(well.longitude, 6)}` : 'Sin coordenadas'],
              ['Puntos de medición', well.points.map((p) => POINT_LABELS[p.label] ?? p.label).join(' · ')],
              ['Sesiones registradas', sessions.length],
              ['Informes de operador', reports.length],
              ['Creado', formatDate(well.createdAt)],
              ['Actualizado', formatDate(well.updatedAt)],
            ]}
          />
        </Card>
        <Card title="Mapa">
          {hasCoords ? (
            <Suspense fallback={<PageLoader label="Cargando mapa…" />}>
              <WellMap wells={[well]} height={240} />
            </Suspense>
          ) : (
            <p className="text-sm text-slate-500">Este pozo no tiene coordenadas. Edítalo para ubicarlo en el mapa.</p>
          )}
        </Card>
      </div>

      <div className="mb-4 flex gap-1 border-b border-slate-200" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${
              tab === t.key ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'sessions' && <SessionsTable sessions={sessions} showWell={false} />}
      {tab === 'reports' && <ReportsTable reports={reports} showWell={false} />}
      {tab === 'assignments' && (
        <Card>
          <WellAssignments wellId={well.id} />
        </Card>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Eliminar pozo"
        message={`¿Eliminar «${well.name}»? Las sesiones e informes se conservan, pero el pozo dejará de aparecer en la app.`}
        confirmLabel="Eliminar"
        loading={pending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          const r = await run(() => uc.wells.delete.execute(principal, companyId, well.id), { success: 'Pozo eliminado' })
          if (r.ok) navigate('/wells')
        }}
      />
    </div>
  )
}
