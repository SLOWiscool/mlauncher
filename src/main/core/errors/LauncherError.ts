export class LauncherError extends Error {
  public readonly code: string
  public readonly details?: Record<string, unknown>

  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(message)
    this.name = 'LauncherError'
    this.code = code
    this.details = details
  }
}

export class FileError extends LauncherError {
  public readonly path: string

  constructor(code: string, message: string, path: string, details?: Record<string, unknown>) {
    super(code, message, { ...details, path })
    this.name = 'FileError'
    this.path = path
  }
}

export class DownloadError extends LauncherError {
  public readonly url: string

  constructor(code: string, message: string, url: string, details?: Record<string, unknown>) {
    super(code, message, { ...details, url })
    this.name = 'DownloadError'
    this.url = url
  }
}

export class ValidationError extends LauncherError {
  public readonly field: string

  constructor(field: string, message: string, details?: Record<string, unknown>) {
    super('VALIDATION_ERROR', message, { ...details, field })
    this.name = 'ValidationError'
    this.field = field
  }
}

export class JavaError extends LauncherError {
  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(code, message, details)
    this.name = 'JavaError'
  }
}

export const ErrorCodes = {
  // General
  UNKNOWN: 'UNKNOWN',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  ACCESS_DENIED: 'ACCESS_DENIED',
  TIMEOUT: 'TIMEOUT',

  // File
  FILE_NOT_FOUND: 'FILE_NOT_FOUND',
  FILE_READ_ERROR: 'FILE_READ_ERROR',
  FILE_WRITE_ERROR: 'FILE_WRITE_ERROR',
  FILE_CORRUPT: 'FILE_CORRUPT',
  FILE_LOCKED: 'FILE_LOCKED',

  // Download
  DOWNLOAD_FAILED: 'DOWNLOAD_FAILED',
  DOWNLOAD_INCOMPLETE: 'DOWNLOAD_INCOMPLETE',
  DOWNLOAD_CANCELLED: 'DOWNLOAD_CANCELLED',
  DOWNLOAD_SPEED_LIMITED: 'DOWNLOAD_SPEED_LIMITED',
  DOWNLOAD_QUEUE_FULL: 'DOWNLOAD_QUEUE_FULL',

  // Settings
  SETTINGS_INVALID: 'SETTINGS_INVALID',
  SETTINGS_READ_FAILED: 'SETTINGS_READ_FAILED',
  SETTINGS_WRITE_FAILED: 'SETTINGS_WRITE_FAILED',

  // Java
  JAVA_NOT_FOUND: 'JAVA_NOT_FOUND',
  JAVA_INVALID: 'JAVA_INVALID',
  JAVA_VERSION_MISMATCH: 'JAVA_VERSION_MISMATCH',
  JAVA_ARCH_MISMATCH: 'JAVA_ARCH_MISMATCH',

  // Installation
  INSTALLATION_NOT_FOUND: 'INSTALLATION_NOT_FOUND',
  INSTALLATION_INVALID: 'INSTALLATION_INVALID',
  INSTALLATION_INCOMPLETE: 'INSTALLATION_INCOMPLETE',

  // Profile
  PROFILE_NOT_FOUND: 'PROFILE_NOT_FOUND',
  PROFILE_INVALID: 'PROFILE_INVALID',

  // Validation
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_PATH: 'INVALID_PATH',
  INVALID_URL: 'INVALID_URL',
  INVALID_VALUE: 'INVALID_VALUE',
  MISSING_REQUIRED: 'MISSING_REQUIRED'
} as const
