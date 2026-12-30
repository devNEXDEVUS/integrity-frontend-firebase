import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { can } from '../../../domain/policies/permissions.js'
import { formatDate, formatNumber } from '../../../shared/format.js'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { Button } from '../../components/Button.jsx'
import { ErrorState, PageLoader } from '../../components/Feedback.jsx'
import { TextInput } from '../../components/Form.jsx'
import { PageHeader } from '../../components/Layout.jsx'
import { DataTable } from '../../components/Table.jsx'

export default function WellsPage() {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const { data, error, loading, reload } = useAsync(async () => {
    const [wells, assignments] = await Promise.all([
      uc.wells.list.execute(principal, companyId),
      uc.assignments.list.execute(principal, companyId),
    ])
    return wells.map((w) => ({ ...w, operators: assignments.filter((a) => a.wellId === w.id).length }))
  }, [companyId])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (data ?? []).filter(
      (w) => !q || w.name.toLowerCase().includes(q) || (w.location ?? '').toLowerCase().includes(q),
    )
  }, [data, query])

  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading && !data) return <PageLoader />

  return (
    <div>
      <PageHeader
        title="Pozos"
        subtitle={`${data.length} pozos activos`}
        actions={can.writeFieldData(principal, companyId) && <Button onClick={() => navigate('/wells/new')}>Nuevo pozo</Button>}
      />
      <TextInput
        className="mb-4 max-w-sm"
        name="q"
        placeholder="Buscar por nombre o ubicación"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Buscar pozos"
      />
      <DataTable
        rows={rows}
        onRowClick={(w) => navigate(`/wells/${w.id}`)}
        empty="No hay pozos"
        columns={[
          { key: 'name', header: 'Nombre', render: (w) => <span className="font-medium text-slate-900">{w.name}</span> },
          { key: 'location', header: 'Ubicación' },
          {
            key: 'coords',
            header: 'Coordenadas',
            render: (w) => (w.latitude !== null ? `${formatNumber(w.latitude, 5)}, ${formatNumber(w.longitude, 5)}` : '—'),
          },
          { key: 'operators', header: 'Operadores asignados' },
          { key: 'createdAt', header: 'Creado', render: (w) => formatDate(w.createdAt) },
        ]}
      />
    </div>
  )
}
