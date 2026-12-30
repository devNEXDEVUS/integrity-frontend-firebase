import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatDate } from '../../../shared/format.js'
import { useCompany, useSession, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useAction } from '../../hooks/useAction.js'
import { Button } from '../../components/Button.jsx'
import { Alert, ErrorState, PageLoader } from '../../components/Feedback.jsx'
import { PageHeader } from '../../components/Layout.jsx'
import { DataTable } from '../../components/Table.jsx'
import { ActiveBadge } from '../../components/Badge.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import { CompanyFormModal } from './CompanyFormModal.jsx'

/** Super admin: all companies. "Entrar" makes a company the active one. */
export default function CompaniesPage() {
  const uc = useUseCases()
  const { principal } = useSession()
  const { companyId, selectCompany, refreshCompany } = useCompany()
  const navigate = useNavigate()
  const { data: companies, error, loading, reload } = useAsync(() => uc.companies.list.execute(principal), [principal.uid])
  const { run, pending } = useAction()
  const [editing, setEditing] = useState(null) // null | 'new' | company
  const [toggling, setToggling] = useState(null)

  const enter = (company, path = '/') => {
    selectCompany(company.id)
    navigate(path)
  }

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading && !companies) return <PageLoader />

  return (
    <div>
      <PageHeader
        title="Empresas"
        subtitle="Administración de clientes de la plataforma"
        actions={<Button onClick={() => setEditing('new')}>Nueva empresa</Button>}
      />
      {!companyId && <Alert tone="info" className="mb-4">Elige una empresa con «Entrar» para gestionar sus pozos, usuarios y datos.</Alert>}
      <DataTable
        rows={companies}
        empty="No hay empresas. Crea la primera."
        columns={[
          { key: 'name', header: 'Nombre', render: (c) => <span className="font-medium text-slate-900">{c.name}</span> },
          { key: 'rut', header: 'RUT / NIT' },
          { key: 'phone', header: 'Teléfono' },
          { key: 'createdAt', header: 'Creada', render: (c) => formatDate(c.createdAt) },
          { key: 'status', header: 'Estado', render: (c) => <ActiveBadge deletedAt={c.deletedAt} /> },
          {
            key: 'actions',
            header: '',
            className: 'text-right',
            render: (c) => (
              <div className="flex justify-end gap-2">
                <Button size="sm" onClick={() => enter(c)}>{c.id === companyId ? 'Activa' : 'Entrar'}</Button>
                <Button size="sm" variant="secondary" onClick={() => setEditing(c)}>Editar</Button>
                <Button size="sm" variant="ghost" onClick={() => setToggling(c)}>{c.deletedAt ? 'Reactivar' : 'Desactivar'}</Button>
              </div>
            ),
          },
        ]}
      />

      {editing && (
        <CompanyFormModal
          company={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            const isNew = editing === 'new'
            setEditing(null)
            reload()
            refreshCompany()
            // New company: go straight to its users to create the first administrator.
            if (isNew) enter(saved, '/users?new=admin')
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(toggling)}
        title={toggling?.deletedAt ? 'Reactivar empresa' : 'Desactivar empresa'}
        message={
          toggling?.deletedAt
            ? `¿Reactivar «${toggling?.name}»?`
            : `¿Desactivar «${toggling?.name}»? Sus datos se conservan; podrás reactivarla después.`
        }
        confirmLabel={toggling?.deletedAt ? 'Reactivar' : 'Desactivar'}
        tone={toggling?.deletedAt ? 'primary' : 'danger'}
        loading={pending}
        onCancel={() => setToggling(null)}
        onConfirm={async () => {
          const r = await run(() => uc.companies.setActive.execute(principal, toggling.id, Boolean(toggling.deletedAt)), { success: 'Empresa actualizada' })
          if (r.ok) { setToggling(null); reload() }
        }}
      />
    </div>
  )
}
