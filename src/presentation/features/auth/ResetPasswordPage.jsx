import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useUseCases } from '../../context/contexts.js'
import { Button } from '../../components/Button.jsx'
import { TextInput } from '../../components/Form.jsx'
import { Alert } from '../../components/Feedback.jsx'
import { AuthLayout } from './AuthLayout.jsx'

export default function ResetPasswordPage() {
  const uc = useUseCases()
  const [email, setEmail] = useState('')
  const [state, setState] = useState({ pending: false, sent: false, error: null })

  const submit = async (e) => {
    e.preventDefault()
    setState({ pending: true, sent: false, error: null })
    try {
      await uc.auth.sendPasswordReset.execute(email)
      setState({ pending: false, sent: true, error: null })
    } catch (err) {
      setState({ pending: false, sent: false, error: err.message })
    }
  }

  return (
    <AuthLayout title="Restablecer contraseña" subtitle="Te enviaremos un enlace por correo">
      <form className="flex flex-col gap-4" onSubmit={submit}>
        {state.error && <Alert tone="error">{state.error}</Alert>}
        {/* Generic message on purpose: it must not reveal whether an e-mail is registered. */}
        {state.sent && <Alert tone="success">Si el correo está registrado, recibirás un enlace para definir una nueva contraseña.</Alert>}
        <TextInput label="Correo" name="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" loading={state.pending}>Enviar enlace</Button>
        <Link to="/login" className="text-center text-sm text-brand-700 hover:underline">Volver al inicio de sesión</Link>
      </form>
    </AuthLayout>
  )
}
