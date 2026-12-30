import { useState } from 'react'
import { POINT_LABELS } from '../../../domain/model/enums.js'
import { can } from '../../../domain/policies/permissions.js'
import { formatNumber } from '../../../shared/format.js'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useAction } from '../../hooks/useAction.js'
import { Button } from '../../components/Button.jsx'
import { ErrorState, PageLoader } from '../../components/Feedback.jsx'
import { PageHeader } from '../../components/Layout.jsx'
import { DataTable } from '../../components/Table.jsx'
import { Badge } from '../../components/Badge.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import { ThresholdFormModal } from './ThresholdFormModal.jsx'

const specificity = (t) => (t.wellId ? 1 : 0) + (t.pointLabel ? 1 : 0)

export default function ThresholdsPage() {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const canManage = can.manageCompany(principal, companyId)
  const { run, pending } = useAction()
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const { data, error, loading, reload } = useAsync(async () => {
    const [wells, thresholds] = await Promise.all([
      uc.wells.list.execute(principal, companyId),
      uc.thresholds.list.execute(principal, companyId),
    ])
    const wellName = new Map(wells.map((w) => [w.id, w.name]))
    const rows = thresholds
      .map((t) => ({
        ...t,
        scope: t.wellId
          ? `${wellName.get(t.wellId) ?? 'Pozo eliminado'}${t.pointLabel ? ` · ${POINT_LABELS[t.pointLabel]}` : ''}`
          : 'Predeterminado de la empresa',
      }))
      .sort((a, b) => specificity(a) - specificity(b) || a.scope.localeCompare(b.scope, 'es'))
    return { wells, rows }
  }, [companyId])

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading && !data) return <PageLoader />

  return (
    <div>
      <PageHeader
        title="Umbrales de alarma"
        subtitle="Límites de presión que la app evalúa durante el registro"
        actions={canManage && <Button onClick={() => setEditing('new')}>Nuevo umbral</Button>}
      />
      <DataTable
        rows={data.rows}
        empty="Sin umbrales: la app no generará alarmas"
        columns={[
          { key: 'scope', header: 'Alcance', render: (t) => <span className="font-medium text-slate-900">{t.scope}</span> },
          { key: 'min', header: 'Mín (psi)', render: (t) => formatNumber(t.minPsi) },
          { key: 'max', header: 'Máx (psi)', render: (t) => formatNumber(t.maxPsi) },
          { key: 'rate', header: 'Cambio (psi/min)', render: (t) => formatNumber(t.maxRatePsiPerMin) },
          {
            key: 'enabled',
            header: 'Estado',
            render: (t) => (t.enabled ? <Badge tone="green">Activo</Badge> : <Badge>Pausado</Badge>),
          },
          {
            key: 'actions',
            header: '',
            className: 'text-right',
            render: (t) =>
              canManage && (
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(t)}>Editar</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(t)}>Eliminar</Button>
                </div>
              ),
          },
        ]}
      />
      {editing && (
        <ThresholdFormModal
          threshold={editing === 'new' ? null : editing}
          wells={data.wells}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Eliminar umbral"
        message={`¿Eliminar el umbral «${deleting?.scope}»?`}
        confirmLabel="Eliminar"
        loading={pending}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          const r = await run(() => uc.thresholds.delete.execute(principal, companyId, deleting.id), {
            success: 'Umbral eliminado',
          })
          if (r.ok) {
            setDeleting(null)
            reload()
          }
        }}
      />
    </div>
  )
}
