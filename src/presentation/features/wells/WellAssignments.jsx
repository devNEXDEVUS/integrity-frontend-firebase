import { Role } from '../../../domain/model/enums.js'
import { can } from '../../../domain/policies/permissions.js'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useAction } from '../../hooks/useAction.js'
import { Checkbox } from '../../components/Form.jsx'
import { ErrorState, PageLoader } from '../../components/Feedback.jsx'

/** Operators assigned to a well (in the app, operators only see their assigned wells). */
export function WellAssignments({ wellId }) {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const canManage = can.manageCompany(principal, companyId)
  const { run, pending } = useAction()
  const { data, error, loading, reload } = useAsync(async () => {
    const [users, assignments] = await Promise.all([
      uc.users.list.execute(principal, companyId),
      uc.assignments.list.execute(principal, companyId),
    ])
    const assigned = new Set(assignments.filter((a) => a.wellId === wellId).map((a) => a.userId))
    return users
      .filter((u) => u.role === Role.OPERATOR && !u.deletedAt)
      .map((u) => ({ ...u, assigned: assigned.has(u.id) }))
  }, [companyId, wellId])

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading && !data) return <PageLoader />
  if (data.length === 0) return <p className="text-sm text-slate-500">No hay operadores activos en la empresa.</p>

  return (
    <ul className="divide-y divide-slate-100">
      {data.map((u) => (
        <li key={u.id} className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium text-slate-800">{u.name}</p>
            <p className="text-xs text-slate-500">{u.email}</p>
          </div>
          <Checkbox
            id={`assign-${u.id}`}
            label={u.assigned ? 'Asignado' : 'Sin asignar'}
            checked={u.assigned}
            disabled={!canManage || pending}
            onChange={async (e) => {
              const assigned = e.target.checked
              const r = await run(
                () => uc.assignments.set.execute(principal, companyId, { wellId, userId: u.id, assigned }),
                { success: assigned ? `${u.name} asignado` : `${u.name} desasignado` },
              )
              if (r.ok) reload()
            }}
          />
        </li>
      ))}
    </ul>
  )
}
