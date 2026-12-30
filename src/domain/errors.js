/**
 * Domain errors. Use cases throw these; the presentation layer shows `message` as-is,
 * so messages are written for end users (Spanish).
 */
export class DomainError extends Error {
  /** @param {string} message @param {string} [code] */
  constructor(message, code = 'domain') {
    super(message)
    this.name = 'DomainError'
    this.code = code
  }
}

export class ValidationError extends DomainError {
  /** @param {string} message @param {string} [field] form field that failed */
  constructor(message, field) {
    super(message, 'validation')
    this.name = 'ValidationError'
    this.field = field
  }
}

export class PermissionError extends DomainError {
  constructor(message = 'No tienes permiso para realizar esta acción') {
    super(message, 'permission')
    this.name = 'PermissionError'
  }
}

export class NotFoundError extends DomainError {
  constructor(message = 'El registro no existe o fue eliminado') {
    super(message, 'not-found')
    this.name = 'NotFoundError'
  }
}
