import { createContext, useContext } from 'react'

/**
 * React contexts of the panel. The UI never imports data adapters: it gets the use cases
 * from UseCasesContext (injected by main.jsx from the composition root).
 */
export const UseCasesContext = createContext(null)
export const SessionContext = createContext(null)
export const CompanyContext = createContext(null)
export const ToastContext = createContext(null)

function useRequiredContext(context, name) {
  const value = useContext(context)
  if (value === null) throw new Error(`${name} se usó fuera de su provider`)
  return value
}

export const useUseCases = () => useRequiredContext(UseCasesContext, 'UseCasesContext')
/** {status:'loading'|'signedIn'|'signedOut', principal, error, signInWithEmail, signInWithGoogle, signOut, clearError} */
export const useSession = () => useRequiredContext(SessionContext, 'SessionContext')
/** {companyId, company, selectCompany, refreshCompany} — the company the panel is working on. */
export const useCompany = () => useRequiredContext(CompanyContext, 'CompanyContext')
export const useToast = () => useRequiredContext(ToastContext, 'ToastContext')

/** principal + active company, the two arguments every company use case takes. */
export function useScope() {
  const { principal } = useSession()
  const { companyId } = useCompany()
  return { principal, companyId }
}
