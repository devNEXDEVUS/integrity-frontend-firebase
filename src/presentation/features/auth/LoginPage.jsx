import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../context/contexts.js'
import { Button } from '../../components/Button.jsx'
import { TextInput } from '../../components/Form.jsx'
import { Alert } from '../../components/Feedback.jsx'
import { AuthLayout } from './AuthLayout.jsx'

export default function LoginPage() {
  const { signInWithEmail, signInWithGoogle, error, clearError } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(null)

  const run = async (kind, action) => {
    setPending(kind)
    try { await action() } finally { setPending(null) }
  }

  return (
    <AuthLayout title="Integrity" subtitle="Panel de administración">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          run('email', () => signInWithEmail(email, password))
        }}
      >
        {error && (
          <Alert tone="error">
            <div className="flex justify-between gap-2">
              <span>{error}</span>
              <button type="button" onClick={clearError} aria-label="Cerrar" className="opacity-60 hover:opacity-100">×</button>
            </div>
          </Alert>
        )}
        <TextInput label="Correo" name="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <TextInput label="Contraseña" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" loading={pending === 'email'} disabled={Boolean(pending)}>Iniciar sesión</Button>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200" /> o <span className="h-px flex-1 bg-slate-200" />
        </div>
        <Button variant="secondary" loading={pending === 'google'} disabled={Boolean(pending)} onClick={() => run('google', signInWithGoogle)}>
          Continuar con Google
        </Button>
        <Link to="/reset-password" className="text-center text-sm text-brand-700 hover:underline">¿Olvidaste tu contraseña?</Link>
        <p className="text-center text-xs text-slate-500">
          Las cuentas las crea el administrador de tu empresa. Google solo funciona con el mismo correo registrado.
        </p>
      </form>
    </AuthLayout>
  )
}
