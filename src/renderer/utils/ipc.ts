export interface IpcEnvelope<T> {
  success: boolean
  data?: T
  error?: {
    code?: string
    message?: string
    details?: Record<string, unknown>
  }
}

export function unwrapIpc<T>(response: T | IpcEnvelope<T>): T {
  if (
    response &&
    typeof response === 'object' &&
    'success' in response &&
    typeof (response as IpcEnvelope<T>).success === 'boolean'
  ) {
    const envelope = response as IpcEnvelope<T>
    if (!envelope.success) {
      throw new Error(envelope.error?.message || 'The launcher action failed')
    }
    return envelope.data as T
  }

  return response as T
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong'
}
