import { useState } from 'react'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { ErrorState, PageLoader } from '../../components/Feedback.jsx'
import { Select, TextInput } from '../../components/Form.jsx'
import { PageHeader } from '../../components/Layout.jsx'
import { SessionsTable } from './SessionsTable.jsx'

const dayStart = (value) => (value ? new Date(`${value}T00:00:00`).getTime() : null)
const dayEnd = (value) => (value ? new Date(`${value}T23:59:59.999`).getTime() : null)

export default function SessionsPage() {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const [filters, setFilters] = useState({ wellId: '', from: '', to: '' })
  const { data, error, loading, reload } = useAsync(async () => {
    const [wells, sessions] = await Promise.all([
      uc.wells.list.execute(principal, companyId, { includeDeleted: true }),
      uc.sessions.list.execute(principal, companyId, {
        wellId: filters.wellId || null,
        from: dayStart(filters.from),
        to: dayEnd(filters.to),
      }),
    ])
    return { wells, sessions, wellNames: new Map(wells.map((w) => [w.id, w.name])) }
  }, [companyId, filters.wellId, filters.from, filters.to])

  const set = (name) => (e) => setFilters((f) => ({ ...f, [name]: e.target.value }))

  return (
    <div>
      <PageHeader title="Sesiones" subtitle="Sesiones de trabajo sincronizadas desde la app (puntos alta y baja)" />
      <div className="mb-4 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
        <Select
          label="Pozo"
          name="wellId"
          placeholder="Todos"
          value={filters.wellId}
          onChange={set('wellId')}
          options={(data?.wells ?? []).filter((w) => !w.deletedAt).map((w) => ({ value: w.id, label: w.name }))}
        />
        <TextInput label="Desde" name="from" type="date" value={filters.from} onChange={set('from')} />
        <TextInput label="Hasta" name="to" type="date" value={filters.to} onChange={set('to')} />
      </div>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <PageLoader />
      ) : (
        <SessionsTable sessions={data.sessions} wellNames={data.wellNames} />
      )}
    </div>
  )
}
