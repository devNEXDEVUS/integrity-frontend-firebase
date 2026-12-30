import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { UseCasesContext } from './context/contexts.js'
import { SessionProvider } from './context/SessionProvider.jsx'
import { CompanyProvider } from './context/CompanyProvider.jsx'
import { ToastProvider } from './context/ToastProvider.jsx'
import { AppShell } from './layout/AppShell.jsx'
import { RedirectIfSignedIn, RequireAuth, RequireCompany, RequireSuperAdmin } from './routes/guards.jsx'
import { PageLoader } from './components/Feedback.jsx'

// Pages are code-split: the login screen does not download charts, maps or Excel.
const LoginPage = lazy(() => import('./features/auth/LoginPage.jsx'))
const ResetPasswordPage = lazy(() => import('./features/auth/ResetPasswordPage.jsx'))
const AccountPage = lazy(() => import('./features/auth/AccountPage.jsx'))
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage.jsx'))
const CompaniesPage = lazy(() => import('./features/companies/CompaniesPage.jsx'))
const CompanyProfilePage = lazy(() => import('./features/companies/CompanyProfilePage.jsx'))
const UsersPage = lazy(() => import('./features/users/UsersPage.jsx'))
const WellsPage = lazy(() => import('./features/wells/WellsPage.jsx'))
const WellFormPage = lazy(() => import('./features/wells/WellFormPage.jsx'))
const WellDetailPage = lazy(() => import('./features/wells/WellDetailPage.jsx'))
const SessionsPage = lazy(() => import('./features/sessions/SessionsPage.jsx'))
const SessionDetailPage = lazy(() => import('./features/sessions/SessionDetailPage.jsx'))
const ReportsPage = lazy(() => import('./features/reports/ReportsPage.jsx'))
const ThresholdsPage = lazy(() => import('./features/thresholds/ThresholdsPage.jsx'))
const NotFoundPage = lazy(() => import('./features/NotFoundPage.jsx'))

/** Root component. `container` comes from the composition root (src/di/container.js). */
export function App({ container }) {
  return (
    <UseCasesContext.Provider value={container.useCases}>
      <ToastProvider>
        <SessionProvider idleTimeoutMinutes={container.settings.idleTimeoutMinutes}>
          <CompanyProvider>
            <BrowserRouter>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route element={<RedirectIfSignedIn />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                  </Route>
                  <Route element={<RequireAuth />}>
                    <Route element={<AppShell />}>
                      <Route path="/account" element={<AccountPage />} />
                      <Route element={<RequireSuperAdmin />}>
                        <Route path="/companies" element={<CompaniesPage />} />
                      </Route>
                      <Route element={<RequireCompany />}>
                        <Route index element={<DashboardPage />} />
                        <Route path="/company" element={<CompanyProfilePage />} />
                        <Route path="/users" element={<UsersPage />} />
                        <Route path="/wells" element={<WellsPage />} />
                        <Route path="/wells/new" element={<WellFormPage />} />
                        <Route path="/wells/:wellId" element={<WellDetailPage />} />
                        <Route path="/wells/:wellId/edit" element={<WellFormPage />} />
                        <Route path="/sessions" element={<SessionsPage />} />
                        <Route path="/sessions/:sessionId" element={<SessionDetailPage />} />
                        <Route path="/reports" element={<ReportsPage />} />
                        <Route path="/thresholds" element={<ThresholdsPage />} />
                      </Route>
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </CompanyProvider>
        </SessionProvider>
      </ToastProvider>
    </UseCasesContext.Provider>
  )
}
