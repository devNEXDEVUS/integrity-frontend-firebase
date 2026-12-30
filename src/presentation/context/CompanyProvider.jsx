import { useCallback, useEffect, useMemo, useState } from 'react'
import { CompanyContext, useSession, useUseCases } from './contexts.js'

const STORAGE_KEY = 'integrity.activeCompanyId'

/**
 * Active company. Company admins/viewers always work on their own company; a super admin
 * picks one (remembered for the browser tab).
 */
export function CompanyProvider({ children }) {
  const uc = useUseCases()
  const { principal } = useSession()
  const [selected, setSelected] = useState(() => sessionStorage.getItem(STORAGE_KEY))
  const [loaded, setLoaded] = useState({ id: null, company: null, version: 0 })
  const [version, setVersion] = useState(0)

  const companyId = principal
    ? principal.isSuperAdmin ? selected || principal.companyId : principal.companyId
    : null

  useEffect(() => {
    if (!principal || !companyId) return undefined
    let alive = true
    uc.companies.get
      .execute(principal, companyId)
      .then((company) => alive && setLoaded({ id: companyId, company, version }))
      .catch(() => alive && setLoaded({ id: companyId, company: null, version }))
    return () => { alive = false }
  }, [uc, principal, companyId, version])

  const selectCompany = useCallback((id) => {
    if (id) sessionStorage.setItem(STORAGE_KEY, id)
    else sessionStorage.removeItem(STORAGE_KEY)
    setSelected(id)
  }, [])

  const value = useMemo(
    () => ({
      companyId,
      company: loaded.id === companyId ? loaded.company : null,
      selectCompany,
      refreshCompany: () => setVersion((v) => v + 1),
    }),
    [companyId, loaded, selectCompany],
  )
  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>
}
