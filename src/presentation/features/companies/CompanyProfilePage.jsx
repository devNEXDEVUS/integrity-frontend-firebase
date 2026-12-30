import { useState } from 'react'
import { formatDate } from '../../../shared/format.js'
import { useCompany } from '../../context/contexts.js'
import { Button } from '../../components/Button.jsx'
import { PageLoader } from '../../components/Feedback.jsx'
import { Card, DetailList, PageHeader } from '../../components/Layout.jsx'
import { CompanyFormModal } from './CompanyFormModal.jsx'

/** Company admin: own company profile. */
export default function CompanyProfilePage() {
  const { company, refreshCompany } = useCompany()
  const [editing, setEditing] = useState(false)
  if (!company) return <PageLoader />
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Empresa" actions={<Button onClick={() => setEditing(true)}>Editar</Button>} />
      <Card>
        <DetailList items={[['Nombre', company.name], ['RUT / NIT', company.rut], ['Teléfono', company.phone], ['Creada', formatDate(company.createdAt)]]} />
      </Card>
      {editing && (
        <CompanyFormModal company={company} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); refreshCompany() }} />
      )}
    </div>
  )
}
