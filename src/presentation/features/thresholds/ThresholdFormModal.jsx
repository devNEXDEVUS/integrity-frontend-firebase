import { PointLabel, POINT_LABELS } from '../../../domain/model/enums.js'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAction } from '../../hooks/useAction.js'
import { useForm } from '../../hooks/useForm.js'
import { Button } from '../../components/Button.jsx'
import { Checkbox, Select, TextInput } from '../../components/Form.jsx'
import { Alert } from '../../components/Feedback.jsx'
import { Modal } from '../../components/Modal.jsx'

const POINT_OPTIONS = Object.values(PointLabel).map((p) => ({ value: p, label: POINT_LABELS[p] }))

export function ThresholdFormModal({ threshold, wells, onClose, onSaved }) {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const { run, pending } = useAction()
  const form = useForm({
    wellId: threshold?.wellId ?? '',
    pointLabel: threshold?.pointLabel ?? '',
    minPsi: threshold?.minPsi ?? '',
    maxPsi: threshold?.maxPsi ?? '',
    maxRatePsiPerMin: threshold?.maxRatePsiPerMin ?? '',
    enabled: threshold?.enabled ?? true,
  })

  const submit = async (e) => {
    e.preventDefault()
    form.setError(null)
    const r = await run(() => uc.thresholds.save.execute(principal, companyId, form.values, threshold?.id ?? null), {
      success: 'Umbral guardado. La app lo aplicará en su próxima sincronización.',
      onError: form.setError,
    })
    if (r.ok) onSaved()
  }

  return (
    <Modal
      open
      title={threshold ? 'Editar umbral' : 'Nuevo umbral'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="threshold-form" loading={pending}>Guardar</Button>
        </>
      }
    >
      <form id="threshold-form" className="grid gap-4" onSubmit={submit}>
        {form.formError && <Alert tone="error">{form.formError}</Alert>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Pozo"
            placeholder="Todos (predeterminado de la empresa)"
            options={wells.map((w) => ({ value: w.id, label: w.name }))}
            {...form.bind('wellId')}
            onChange={(e) =>
              form.setValues((v) => ({ ...v, wellId: e.target.value, pointLabel: e.target.value ? v.pointLabel : '' }))
            }
            error={form.fieldError('wellId')}
          />
          <Select
            label="Punto"
            placeholder="Ambos"
            options={POINT_OPTIONS}
            disabled={!form.values.wellId}
            {...form.bind('pointLabel')}
            error={form.fieldError('pointLabel')}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TextInput label="Mínimo (psi)" inputMode="decimal" {...form.bind('minPsi')} error={form.fieldError('minPsi')} />
          <TextInput label="Máximo (psi)" inputMode="decimal" {...form.bind('maxPsi')} error={form.fieldError('maxPsi')} />
          <TextInput
            label="Cambio máx. (psi/min)"
            inputMode="decimal"
            {...form.bind('maxRatePsiPerMin')}
            error={form.fieldError('maxRatePsiPerMin')}
          />
        </div>
        <Checkbox label="Activo" {...form.bind('enabled')} checked={form.values.enabled} />
        <p className="text-xs text-slate-500">
          Prioridad en la app: pozo + punto → pozo → predeterminado de la empresa. Deja un límite vacío para no evaluarlo.
        </p>
      </form>
    </Modal>
  )
}
