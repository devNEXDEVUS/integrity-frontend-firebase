import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { can } from '../../domain/policies/permissions.js'
import { useCompany, useSession, useUseCases } from '../context/contexts.js'
import { useAsync } from '../hooks/useAsync.js'
import { RoleBadge } from '../components/Badge.jsx'

const NAV = [
  { to: '/', label: 'Tablero', end: true, needsCompany: true },
  { to: '/wells', label: 'Pozos', needsCompany: true },
  { to: '/sessions', label: 'Sesiones', needsCompany: true },
  { to: '/reports', label: 'Informes', needsCompany: true },
  { to: '/thresholds', label: 'Umbrales', needsCompany: true },
  { to: '/users', label: 'Usuarios', needsCompany: true },
  { to: '/company', label: 'Empresa', needsCompany: true, show: (p, cid) => can.manageCompany(p, cid) },
  { to: '/companies', label: 'Empresas', show: (p) => can.manageCompanies(p) },
]

function CompanySwitcher() {
  const uc = useUseCases()
  const { principal } = useSession()
  const { companyId, selectCompany } = useCompany()
  const navigate = useNavigate()
  const { data: companies = [] } = useAsync(() => uc.companies.list.execute(principal), [principal.uid])
  return (
    <select
      aria-label="Empresa activa"
      className="max-w-56 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"
      value={companyId ?? ''}
      onChange={(e) => {
        selectCompany(e.target.value || null)
        navigate(e.target.value ? '/' : '/companies')
      }}
    >
      <option value="">— Elegir empresa —</option>
      {companies.map((c) => (
        <option key={c.id} value={c.id}>{c.name}{c.deletedAt ? ' (inactiva)' : ''}</option>
      ))}
    </select>
  )
}

/** Authenticated layout: sidebar + top bar + routed page. */
export function AppShell() {
  const { principal, signOut } = useSession()
  const { companyId, company } = useCompany()
  const [menuOpen, setMenuOpen] = useState(false)
  const items = NAV.filter((i) => (!i.needsCompany || companyId) && (!i.show || i.show(principal, companyId)))

  return (
    <div className="flex min-h-full">
      <aside className={`${menuOpen ? 'block' : 'hidden'} fixed inset-y-0 left-0 z-40 w-60 border-r border-slate-200 bg-white md:static md:block`}>
        <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 font-bold text-white">I</span>
          <div className="leading-tight">
            <p className="font-semibold text-slate-900">Integrity</p>
            <p className="text-xs text-slate-500">Administración</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1 p-3" onClick={() => setMenuOpen(false)}>
          {items.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-100'}`
              }
            >
              {i.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" onClick={() => setMenuOpen((v) => !v)} aria-label="Menú">☰</button>
            {principal.isSuperAdmin ? (
              <CompanySwitcher />
            ) : (
              <span className="text-sm font-medium text-slate-700">{company?.name ?? ''}</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-800">{principal.name}</p>
              <p className="text-xs text-slate-500">{principal.email}</p>
            </div>
            <RoleBadge role={principal.role} isSuperAdmin={principal.isSuperAdmin} />
            {principal.isSuperAdmin && principal.role && <RoleBadge role={null} isSuperAdmin />}
            <NavLink to="/account" className="rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100">Cuenta</NavLink>
            <button type="button" onClick={() => signOut()} className="rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100">Salir</button>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
