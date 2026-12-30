/**
 * Reads the build-time configuration (Vite `VITE_*` variables from .env.local / .env.production).
 * The Firebase web config is NOT a secret (it identifies the project); security comes from
 * Authentication + Realtime Database Security Rules. It is still kept out of git per environment.
 */
const FIREBASE_KEYS = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  databaseURL: 'VITE_FIREBASE_DATABASE_URL',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  appId: 'VITE_FIREBASE_APP_ID',
}

export class ConfigError extends Error {}

export function readAppConfig(env = import.meta.env) {
  const firebase = {}
  const missing = []
  for (const [key, envName] of Object.entries(FIREBASE_KEYS)) {
    const value = env[envName]
    if (!value) missing.push(envName)
    else firebase[key] = value
  }
  if (env.VITE_FIREBASE_STORAGE_BUCKET) firebase.storageBucket = env.VITE_FIREBASE_STORAGE_BUCKET
  if (env.VITE_FIREBASE_MESSAGING_SENDER_ID) firebase.messagingSenderId = env.VITE_FIREBASE_MESSAGING_SENDER_ID
  if (missing.length) {
    throw new ConfigError(`Faltan variables de entorno: ${missing.join(', ')}. Copia .env.example a .env.local y complétalo.`)
  }
  const idle = Number(env.VITE_IDLE_TIMEOUT_MINUTES ?? 30)
  return Object.freeze({
    firebase: Object.freeze(firebase),
    idleTimeoutMinutes: Number.isFinite(idle) && idle > 0 ? idle : 30,
  })
}
