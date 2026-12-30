import { Link } from 'react-router-dom'
import { EmptyState } from '../components/Feedback.jsx'

export default function NotFoundPage() {
  return <EmptyState title="Página no encontrada" description="La dirección no existe." action={<Link className="text-brand-700 underline" to="/">Ir al inicio</Link>} />
}
