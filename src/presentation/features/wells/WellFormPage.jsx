import { Suspense, lazy } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useScope, useUseCases } from '../../context/contexts.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useAction } from '../../hooks/useAction.js'
import { useForm } from '../../hooks/useForm.js'
import { Button } from '../../components/Button.jsx'
import { Alert, ErrorState, PageLoader } from '../../components/Feedback.jsx'
import { TextInput } from '../../components/Form.jsx'
import { Card, PageHeader } from '../../components/Layout.jsx'

const WellMap = lazy(() => import('../../components/WellMap.jsx'))

function WellForm({ well }) {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const navigate = useNavigate()
  const { run, pending } = useAction()
  const form = useForm({
    name: well?.name ?? '',
    location: well?.location ?? '',
    latitude: well?.latitude ?? '',
    longitude: well?.longitude ?? '',
  })
  const lat = Number(form.values.latitude)
  const lng = Number(form.values.longitude)
  const hasCoords =
    form.values.latitude !== '' && form.values.longitude !== '' && Number.isFinite(lat) && Number.isFinite(lng)

  const submit = async (e) => {
    e.preventDefault()
    form.setError(null)
    const r = await run(() => uc.wells.save.execute(principal, companyId, form.values, well?.id ?? null), {
      success: well ? 'Pozo actualizado' : 'Pozo creado (con sus puntos alta y baja)',
      onError: form.setError,
    })
    if (r.ok) navigate(`/wells/${r.value.id}`)
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
      <Card title="Datos del pozo">
        <div className="grid gap-4">
          {form.formError && <Alert tone="error">{form.formError}</Alert>}
          <TextInput label="Nombre" required {...form.bind('name')} error={form.fieldError('name')} />
          <TextInput label="Ubicación / referencia" {...form.bind('location')} error={form.fieldError('location')} />
          <div className="grid grid-cols-2 gap-4">
            <TextInput label="Latitud" inputMode="decimal" placeholder="4.6097" {...form.bind('latitude')} error={form.fieldError('latitude')} />
            <TextInput label="Longitud" inputMode="decimal" placeholder="-74.0817" {...form.bind('longitude')} error={form.fieldError('longitude')} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={pending}>Guardar</Button>
            <Button variant="secondary" onClick={() => navigate(-1)}>Cancelar</Button>
            {hasCoords && (
              <Button variant="ghost" onClick={() => form.setValues((v) => ({ ...v, latitude: '', longitude: '' }))}>
                Quitar coordenadas
              </Button>
            )}
          </div>
        </div>
      </Card>
      <Card title="Ubicación en el mapa">
        <p className="mb-3 text-sm text-slate-500">Haz clic en el mapa para fijar las coordenadas.</p>
        <Suspense fallback={<PageLoader label="Cargando mapa…" />}>
          <WellMap
            height={360}
            selected={hasCoords ? { latitude: lat, longitude: lng } : null}
            onPick={({ latitude, longitude }) => form.setValues((v) => ({ ...v, latitude, longitude }))}
          />
        </Suspense>
      </Card>
    </form>
  )
}

/** Create (/wells/new) or edit (/wells/:wellId/edit). */
export default function WellFormPage() {
  const uc = useUseCases()
  const { principal, companyId } = useScope()
  const { wellId } = useParams()
  const { data: well, error, loading, reload } = useAsync(
    () => (wellId ? uc.wells.get.execute(principal, companyId, wellId) : Promise.resolve(null)),
    [companyId, wellId ?? 'new'],
  )
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (loading) return <PageLoader />
  return (
    <div>
      <PageHeader title={wellId ? 'Editar pozo' : 'Nuevo pozo'} subtitle={well?.name} />
      <WellForm well={well} />
    </div>
  )
}
