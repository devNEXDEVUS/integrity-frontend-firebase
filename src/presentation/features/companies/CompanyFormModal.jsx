import { useUseCases, useSession } from '../../context/contexts.js'
import { useAction } from '../../hooks/useAction.js'
import { useForm } from '../../hooks/useForm.js'
import { Button } from '../../components/Button.jsx'
import { TextInput } from '../../components/Form.jsx'
import { Alert } from '../../components/Feedback.jsx'
import { Modal } from '../../components/Modal.jsx'

/** Create (company = null) or edit a company. */
export function CompanyFormModal({ company, onClose, onSaved }) {
  const uc = useUseCases()
  const { principal } = useSession()
  const { run, pending } = useAction()
  const form = useForm({ name: company?.name ?? '', rut: company?.rut ?? '', phone: company?.phone ?? '' })

  const submit = async (e) => {
    e.preventDefault()
    form.setError(null)
    const r = await run(() => uc.companies.save.execute(principal, form.values, company?.id ?? null), {
      success: company ? 'Empresa actualizada' : 'Empresa creada',
      onError: form.setError,
    })
    if (r.ok) onSaved(r.value)
  }

  return (
    <Modal
      open
      title={company ? 'Editar empresa' : 'Nueva empresa'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="company-form" loading={pending}>Guardar</Button>
        </>
      }
    >
      <form id="company-form" className="grid gap-4" onSubmit={submit}>
        {form.formError && <Alert tone="error">{form.formError}</Alert>}
        <TextInput label="Nombre" required {...form.bind('name')} error={form.fieldError('name')} />
        <TextInput label="RUT / NIT" {...form.bind('rut')} error={form.fieldError('rut')} />
        <TextInput label="Teléfono" {...form.bind('phone')} error={form.fieldError('phone')} />
      </form>
    </Modal>
  )
}
