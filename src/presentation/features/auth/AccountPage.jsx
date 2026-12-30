import { useSession, useUseCases } from '../../context/contexts.js'
import { useAction } from '../../hooks/useAction.js'
import { useForm } from '../../hooks/useForm.js'
import { Button } from '../../components/Button.jsx'
import { TextInput } from '../../components/Form.jsx'
import { Alert } from '../../components/Feedback.jsx'
import { Card, DetailList, PageHeader } from '../../components/Layout.jsx'
import { RoleBadge } from '../../components/Badge.jsx'

export default function AccountPage() {
  const uc = useUseCases()
  const { principal } = useSession()
  const { run, pending } = useAction()
  const form = useForm({ current: '', next: '', confirmation: '' })

  const submit = async (e) => {
    e.preventDefault()
    form.setError(null)
    const r = await run(() => uc.auth.changePassword.execute(form.values), {
      success: 'Contraseña actualizada',
      onError: form.setError,
    })
    if (r.ok) form.setValues({ current: '', next: '', confirmation: '' })
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Mi cuenta" />
      {!principal.companyId && !principal.isSuperAdmin && (
        <Alert tone="warning" className="mb-4">Tu cuenta no tiene una empresa asignada.</Alert>
      )}
      <Card title="Datos" className="mb-6">
        <DetailList
          items={[
            ['Nombre', principal.name],
            ['Correo', principal.email],
            ['Rol', <RoleBadge key="r" role={principal.role} isSuperAdmin={principal.isSuperAdmin} />],
            ['Superadministrador', principal.isSuperAdmin ? 'Sí' : 'No'],
          ]}
        />
      </Card>
      <Card title="Cambiar contraseña">
        <form className="grid max-w-md gap-4" onSubmit={submit}>
          {form.formError && <Alert tone="error">{form.formError}</Alert>}
          <TextInput label="Contraseña actual" type="password" autoComplete="current-password" {...form.bind('current')} error={form.fieldError('current')} />
          <TextInput label="Nueva contraseña" type="password" autoComplete="new-password" hint="Mínimo 8 caracteres" {...form.bind('next')} error={form.fieldError('next')} />
          <TextInput label="Confirmar nueva contraseña" type="password" autoComplete="new-password" {...form.bind('confirmation')} error={form.fieldError('confirmation')} />
          <div><Button type="submit" loading={pending}>Actualizar contraseña</Button></div>
        </form>
      </Card>
    </div>
  )
}
