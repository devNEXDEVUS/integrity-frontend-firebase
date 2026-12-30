import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { can } from '../../domain/policies/permissions.js'
import { useCompany, useSession } from '../context/contexts.js'
import { PageLoader } from '../components/Feedback.jsx'

/**
 * UI guards. They only improve navigation: the real enforcement is in the use cases
 * (`ensure`) and, above all, in the Firebase Security Rules.
 */
export function RequireAuth() {
  const { status } = useSession()
  const location = useLocation()
  if (status === 'loading') return <PageLoader label="Verificando sesión…" />
  if (status !== 'signedIn') return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

export function RedirectIfSignedIn() {
  const { status } = useSession()
  const location = useLocation()
  if (status === 'loading') return <PageLoader label="Verificando sesión…" />
  if (status === 'signedIn') return <Navigate to={location.state?.from ?? '/'} replace />
  return <Outlet />
}

/** Company pages need an active company (a super admin picks one in /companies). */
export function RequireCompany() {
  const { principal } = useSession()
  const { companyId } = useCompany()
  if (!companyId) return <Navigate to={principal.isSuperAdmin ? '/companies' : '/account'} replace />
  return <Outlet />
}

export function RequireSuperAdmin() {
  const { principal } = useSession()
  if (!can.manageCompanies(principal)) return <Navigate to="/" replace />
  return <Outlet />
}
