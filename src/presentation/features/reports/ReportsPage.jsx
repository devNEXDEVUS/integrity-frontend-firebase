import { useState } from 'react'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { ErrorState, PageLoader } from '../../components/Feedback.jsx'
import { Select } from '../../components/Form.jsx'
import { PageHeader } from '../../components/Layout.jsx'
import { ReportsTable } from './ReportsTable.jsx'

export default function ReportsPage() {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const [wellId, setWellId] = useState('')
  const { data, error, loading, reload } = useAsync(async () => {
    const [wells, reports] = await Promise.all([
      uc.wells.list.execute(principal, companyId),
      uc.reports.list.execute(principal, companyId, { wellId: wellId || null }),
    ])
    return { wells, reports }
  }, [companyId, wellId])

  return (
    <div>
      <PageHeader title="Informes de operador" subtitle="Registrados en campo desde la app" />
      <Select
        className="mb-4 max-w-xs"
        label="Pozo"
        name="wellId"
        placeholder="Todos"
        value={wellId}
        onChange={(e) => setWellId(e.target.value)}
        options={(data?.wells ?? []).map((w) => ({ value: w.id, label: w.name }))}
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <PageLoader />
      ) : (
        <ReportsTable reports={data.reports} />
      )}
    </div>
  )
}
