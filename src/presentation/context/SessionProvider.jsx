import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SessionContext, useUseCases } from './contexts.js'
import { useIdleTimer } from '../hooks/useIdleTimer.js'

/**
 * Authentication state. Every Firebase auth change is turned into a Principal by the
 * ResolvePrincipal use case; accounts that cannot use the panel are signed out with a reason.
 */
export function SessionProvider({ idleTimeoutMinutes, children }) {
  const uc = useUseCases()
  const [state, setState] = useState({ status: 'loading', principal: null, error: null })
  const signingIn = useRef(false)

  const resolve = useCallback(
    async (authUser) => {
      if (!authUser) {
        setState((s) => ({ status: 'signedOut', principal: null, error: s.error }))
        return
      }
      try {
        const principal = await uc.auth.resolvePrincipal.execute(authUser)
        setState({ status: 'signedIn', principal, error: null })
      } catch (e) {
        await uc.auth.signOut.execute().catch(() => {})
        setState({ status: 'signedOut', principal: null, error: e.message })
      }
    },
    [uc],
  )

  useEffect(
    () => uc.auth.observe.execute((authUser) => {
      if (!signingIn.current) resolve(authUser)
    }),
    [uc, resolve],
  )

  /** Runs a sign-in use case and resolves the principal itself (ignoring the observer meanwhile). */
  const runSignIn = useCallback(
    async (action) => {
      signingIn.current = true
      setState((s) => ({ ...s, error: null }))
      try {
        await resolve(await action())
      } catch (e) {
        setState({ status: 'signedOut', principal: null, error: e.code === 'cancelled' ? null : e.message })
      } finally {
        signingIn.current = false
      }
    },
    [resolve],
  )

  const signOut = useCallback(
    async (reason = null) => {
      sessionStorage.clear()
      await uc.auth.signOut.execute().catch(() => {})
      setState({ status: 'signedOut', principal: null, error: reason })
    },
    [uc],
  )

  useIdleTimer({
    enabled: state.status === 'signedIn',
    minutes: idleTimeoutMinutes,
    onIdle: () => signOut('Tu sesión se cerró por inactividad. Vuelve a iniciar sesión.'),
  })

  const value = useMemo(
    () => ({
      ...state,
      signInWithEmail: (email, password) => runSignIn(() => uc.auth.signInWithEmail.execute(email, password)),
      signInWithGoogle: () => runSignIn(() => uc.auth.signInWithGoogle.execute()),
      signOut,
      clearError: () => setState((s) => ({ ...s, error: null })),
    }),
    [state, runSignIn, signOut, uc],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
