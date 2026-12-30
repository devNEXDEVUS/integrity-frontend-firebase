import { DomainError, PermissionError } from '../../domain/errors.js'

/** Translates Firebase SDK errors into domain errors with user-facing messages. */

export const isPermissionDenied = (e) =>
  e?.code === 'PERMISSION_DENIED' || /permission[_ ]denied/i.test(e?.message ?? '')

export function mapDatabaseError(e) {
  if (e instanceof DomainError) return e
  if (isPermissionDenied(e)) {
    return new PermissionError('Firebase rechazó la operación por permisos. Verifica tu rol o vuelve a iniciar sesión.')
  }
  if (/network|offline|disconnected/i.test(e?.message ?? '')) {
    return new DomainError('Sin conexión con Firebase. Revisa tu internet e inténtalo de nuevo.', 'network')
  }
  return new DomainError(e?.message || 'Error inesperado al acceder a los datos')
}

const AUTH_MESSAGES = {
  'auth/invalid-credential': 'Correo o contraseña incorrectos',
  'auth/invalid-login-credentials': 'Correo o contraseña incorrectos',
  'auth/wrong-password': 'Correo o contraseña incorrectos',
  'auth/user-not-found': 'Correo o contraseña incorrectos',
  'auth/invalid-email': 'Correo no válido',
  'auth/user-disabled': 'Esta cuenta está deshabilitada',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos o restablece tu contraseña.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu internet e inténtalo de nuevo.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Si fue dada de baja, reactívala desde la lista.',
  'auth/weak-password': 'La contraseña es demasiado débil',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes para este sitio.',
  'auth/account-exists-with-different-credential': 'Ya existe una cuenta con ese correo. Entra con tu contraseña.',
  'auth/unauthorized-domain':
    'Este dominio no está autorizado en Firebase Authentication (Configuración → Dominios autorizados).',
  'auth/requires-recent-login': 'Por seguridad vuelve a iniciar sesión y repite la operación.',
  'auth/operation-not-allowed': 'Este método de inicio de sesión no está habilitado en Firebase.',
}

const CANCELLED = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'])

export function mapAuthError(e) {
  if (e instanceof DomainError) return e
  if (CANCELLED.has(e?.code)) return new DomainError('Inicio de sesión cancelado', 'cancelled')
  return new DomainError(AUTH_MESSAGES[e?.code] ?? 'No se pudo completar la autenticación', 'auth')
}
