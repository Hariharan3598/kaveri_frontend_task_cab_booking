import {
  MOCK_FAILURE_RATE,
  MOCK_LATENCY_MAX_MS,
  MOCK_LATENCY_MIN_MS,
} from '../constants/app'
import { ApiError, ApiErrorCode } from '../types/api'

/**
 * Mock transport layer.
 *
 * Every service call goes through `mockRequest`, which simulates network
 * latency and can fail. This is the ONLY module that knows the backend is fake:
 * replacing it with a real `fetch` wrapper is the whole migration path to a live
 * API, and no service or component would need to change.
 */

/** Resolves after `ms` milliseconds. */
export const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, ms))
  })

/** A random latency within the configured range. */
const randomLatencyMs = (): number =>
  MOCK_LATENCY_MIN_MS +
  Math.random() * Math.max(0, MOCK_LATENCY_MAX_MS - MOCK_LATENCY_MIN_MS)

export interface MockRequestOptions {
  /** Overrides the simulated latency. Defaults to a random value in the configured range. */
  readonly latencyMs?: number
  /** Overrides the simulated failure probability (0–1). Defaults to MOCK_FAILURE_RATE. */
  readonly failureRate?: number
  /** Aborts the pending request, e.g. when the component unmounts. */
  readonly signal?: AbortSignal
}

/**
 * Runs `resolver` as though it were a network call: waits, may fail, then
 * returns the result.
 *
 * `resolver` is invoked only after the simulated latency, so it reads the data
 * store at "response time" rather than "request time" — matching how a real
 * backend behaves.
 *
 * Throws `ApiError(NETWORK_ERROR)` on a simulated failure, and rejects with an
 * `AbortError` if `signal` is aborted while in flight.
 */
export const mockRequest = async <T>(
  resolver: () => T,
  options: MockRequestOptions = {},
): Promise<T> => {
  const {
    latencyMs = randomLatencyMs(),
    failureRate = MOCK_FAILURE_RATE,
    signal,
  } = options

  throwIfAborted(signal)

  await delay(latencyMs)

  throwIfAborted(signal)

  if (Math.random() < failureRate) {
    throw new ApiError(
      ApiErrorCode.Network,
      'Network error. Please check your connection and try again.',
    )
  }

  return resolver()
}

/** Raises the standard DOMException if the caller has aborted the request. */
const throwIfAborted = (signal: AbortSignal | undefined): void => {
  if (signal?.aborted) {
    throw new DOMException('The request was aborted.', 'AbortError')
  }
}

/** True when a caught value is an abort, which callers should ignore rather than surface. */
export const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'AbortError'
