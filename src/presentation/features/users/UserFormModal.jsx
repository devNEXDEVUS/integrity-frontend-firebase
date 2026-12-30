import { Role, ROLE_LABELS } from '../../../domain/model/enums.js'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAction } from '../../hooks/useAction.js'
import { useForm } from '../../hooks/useForm.js'
import { Button } from '../../components/Button.jsx'
import { Select, TextInput } from '../../components/Form.jsx'
import { Alert } from '../../components/Feedback.jsx'
import { Modal } from '../../components/Modal.jsx'

const ROLE_OPTIONS = Object.values(Role).map((r) => ({ value: r, label: ROLE_LABELS[r] }))

/** Create (user = null) or edit (name + role) a user of the active company. */
export function UserFormModal({ user, defaultRole = Role.OPERATOR, onClose, onSaved }) {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const { run, pending } = useAction()
  const form = useForm({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? defaultRole })

  const submit = async (e) => {
    e.preventDefault()
    form.setError(null)
    const r = user
      ? await run(() => uc.users.update.execute(principal, companyId, user.id, form.values), {
          success: 'Usuario actualizado',
          onError: form.setError,
        })
      : await run(() => uc.users.create.execute(principal, companyId, form.values), {
          success: (res) =>
            res.inviteSent
              ? `Usuario creado. Se envió un correo a ${res.profile.email} para definir su contraseña.`
              : 'Usuario creado, pero no se pudo enviar el correo. Usa «Reenviar acceso».',
          onError: form.setError,
        })
    if (r.ok) onSaved()
  }

  return (
    <Modal
      open
      title={user ? 'Editar usuario' : 'Nuevo usuario'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="user-form" loading={pending}>{user ? 'Guardar' : 'Crear y enviar acceso'}</Button>
        </>
      }
    >
      <form id="user-form" className="grid gap-4" onSubmit={submit}>
        {form.formError && <Alert tone="error">{form.formError}</Alert>}
        <TextInput label="Nombre" required {...form.bind('name')} error={form.fieldError('name')} />
        <TextInput
          label="Correo"
          type="email"
          required
          disabled={Boolean(user)}
          hint={user ? 'El correo es el usuario de acceso y no se puede cambiar.' : 'Recibirá un enlace para definir su contraseña.'}
          {...form.bind('email')}
          error={form.fieldError('email')}
        />
        <Select
          label="Rol"
          options={ROLE_OPTIONS}
          {...form.bind('role')}
          error={form.fieldError('role')}
          hint="Administrador: gestiona la empresa · Operador: registra en campo (app) · Consulta: solo lectura"
        />
      </form>
    </Modal>
  )
}
