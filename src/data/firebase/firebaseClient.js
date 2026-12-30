import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, initializeAuth, browserPopupRedirectResolver } from 'firebase/auth'
import { getDatabase } from 'firebase/database'

/** Single Firebase app for the panel (the only module that initializes the SDK). */
export function createFirebaseClient(firebaseConfig) {
  const app = initializeApp(firebaseConfig)
  const auth = initializeAuth(app, {
    persistence: browserLocalPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  })
  auth.languageCode = 'es' // password-reset e-mails in Spanish
  const db = getDatabase(app)
  return { app, auth, db, firebaseConfig }
}
