import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Role } from '../../../domain/model/enums.js'
import { can } from '../../../domain/policies/permissions.js'
import { formatDate } from '../../../shared/format.js'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useAction } from '../../hooks/useAction.js'
import { Button } from '../../components/Button.jsx'
import { Alert, ErrorState, PageLoader } from '../../components/Feedback.jsx'
import { PageHeader } from '../../components/Layout.jsx'
import { DataTable } from '../../components/Table.jsx'
import { ActiveBadge, RoleBadge } from '../../components/Badge.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import { UserFormModal } from './UserFormModal.jsx'

export default function UsersPage() {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const [params, setParams] = useSearchParams()
  const canManage = can.manageCompany(principal, companyId)
  const { data: users, error, loading, reload } = useAsync(() => uc.users.list.execute(principal, companyId), [companyId])
  const { run, pending } = useAction()
  const [editing, setEditing] = useState(() => (params.get('new') ? 'new' : null))
  const [toggling, setToggling] = useState(null)

  const closeForm = () => {
    setEditing(null)
    if (params.get('new')) setParams({}, { replace: true })
  }

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading && !users) return <PageLoader />

  const hasAdmin = users.some((u) => u.role === Role.ADMIN && !u.deletedAt)

  return (
    <div>
      <PageHeader
        title="Usuarios"
        subtitle="Cuentas de la empresa (app y panel)"
        actions={canManage && <Button onClick={() => setEditing('new')}>Nuevo usuario</Button>}
      />
      {!hasAdmin && canManage && (
        <Alert tone="warning" className="mb-4">Esta empresa no tiene administrador activo. Crea uno para que pueda gestionarla.</Alert>
      )}
      <DataTable
        rows={users}
        empty="No hay usuarios en esta empresa"
        columns={[
          {
            key: 'name',
            header: 'Nombre',
            render: (u) => <span className="font-medium text-slate-900">{u.name}{u.id === principal.uid ? ' (tú)' : ''}</span>,
          },
          { key: 'email', header: 'Correo' },
          { key: 'role', header: 'Rol', render: (u) => <RoleBadge role={u.role} /> },
          { key: 'createdAt', header: 'Alta', render: (u) => formatDate(u.createdAt) },
          { key: 'status', header: 'Estado', render: (u) => <ActiveBadge deletedAt={u.deletedAt} /> },
          {
            key: 'actions',
            header: '',
            className: 'text-right',
            render: (u) =>
              canManage && (
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(u)}>Editar</Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    onClick={() =>
                      run(() => uc.users.resendInvite.execute(principal, companyId, u.id), {
                        success: (email) => `Enlace de acceso enviado a ${email}`,
                      })
                    }
                  >
                    Reenviar acceso
                  </Button>
                  {u.id !== principal.uid && (
                    <Button size="sm" variant="ghost" onClick={() => setToggling(u)}>{u.deletedAt ? 'Reactivar' : 'Dar de baja'}</Button>
                  )}
                </div>
              ),
          },
        ]}
      />
      {editing && (
        <UserFormModal
          user={editing === 'new' ? null : editing}
          defaultRole={params.get('new') === 'admin' ? Role.ADMIN : Role.OPERATOR}
          onClose={closeForm}
          onSaved={() => {
            closeForm()
            reload()
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(toggling)}
        title={toggling?.deletedAt ? 'Reactivar usuario' : 'Dar de baja'}
        message={
          toggling?.deletedAt
            ? `¿Reactivar a ${toggling?.name}?`
            : `${toggling?.name} perderá el acceso a la app y al panel. ¿Continuar?`
        }
        confirmLabel={toggling?.deletedAt ? 'Reactivar' : 'Dar de baja'}
        tone={toggling?.deletedAt ? 'primary' : 'danger'}
        loading={pending}
        onCancel={() => setToggling(null)}
        onConfirm={async () => {
          const r = await run(
            () => uc.users.setActive.execute(principal, companyId, toggling.id, Boolean(toggling.deletedAt)),
            { success: 'Usuario actualizado' },
          )
          if (r.ok) {
            setToggling(null)
            reload()
          }
        }}
      />
    </div>
  )
}
