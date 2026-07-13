/** Machine-readable reason a mock API call failed. */
export const ApiErrorCode = {
  /** Simulated network/transport failure. Retryable. */
  Network: 'NETWORK_ERROR',
  /** A referenced entity (location, ride type, trip) does not exist. */
  NotFound: 'NOT_FOUND',
  /** The request was rejected because it was invalid. */
  Validation: 'VALIDATION_ERROR',
  /** No driver could be allocated for the requested ride type. */
  NoDriverAvailable: 'NO_DRIVER_AVAILABLE',
  /** The action is not legal in the entity's current state (e.g. cancelling a finished trip). */
  Conflict: 'CONFLICT',
} as const

export type ApiErrorCode = (typeof ApiErrorCode)[keyof typeof ApiErrorCode]

/**
 * The single error type thrown by every service.
 *
 * Callers can branch on `code` instead of matching error message strings, which
 * keeps the UI's error handling stable when copy changes.
 */
export class ApiError extends Error {
  readonly code: ApiErrorCode

  constructor(code: ApiErrorCode, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

/** True when an unknown caught value is an ApiError. */
export const isApiError = (error: unknown): error is ApiError =>
  error instanceof ApiError

/**
 * Converts any caught value into a message safe to show a user.
 *
 * `catch` binds `unknown`, so this is the one place that reasons about what a
 * thrown value might be, instead of every call site doing it.
 */
export const getErrorMessage = (error: unknown): string => {
  if (isApiError(error)) {
    return error.message
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'Something went wrong. Please try again.'
}

/** Whether the user should be offered a retry for this failure. */
export const isRetryableError = (error: unknown): boolean =>
  isApiError(error) && error.code === ApiErrorCode.Network
