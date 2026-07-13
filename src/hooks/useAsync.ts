import { useCallback, useEffect, useState } from 'react'
import { RequestStatus } from '../context/tripReducer'
import { isAbortError } from '../services/mockApi'
import { getErrorMessage } from '../types/api'

/**
 * Runs an async fetch on mount and exposes its loading, error, and data states.
 *
 * Every read-only fetch in the app goes through this hook, so loading and error
 * handling are implemented once rather than re-derived (and forgotten) in each
 * component.
 *
 * The request is aborted on unmount and whenever `fetcher` changes, so a slow
 * response cannot set state on an unmounted component or overwrite a newer
 * result with a stale one.
 *
 * `fetcher` MUST be referentially stable — wrap it in `useCallback` at the call
 * site — otherwise the effect re-runs on every render and refetches in a loop.
 */
export interface AsyncState<T> {
  readonly data: T | null
  readonly status: RequestStatus
  readonly error: string | null
  readonly isLoading: boolean
  /** Re-runs the fetch, e.g. from a "Try again" button. */
  readonly refetch: () => void
}

interface InternalState<T> {
  readonly data: T | null
  readonly status: RequestStatus
  readonly error: string | null
}

export const useAsync = <T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
): AsyncState<T> => {
  // Starts in LOADING rather than IDLE because the effect below fires
  // immediately on mount. Setting LOADING inside the effect would be a
  // synchronous setState in an effect body, which causes a cascading render.
  const [state, setState] = useState<InternalState<T>>({
    data: null,
    status: RequestStatus.Loading,
    error: null,
  })

  /** Incremented by `refetch` to re-trigger the effect. */
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let isCurrent = true

    fetcher(controller.signal)
      .then((data) => {
        if (!isCurrent) {
          return
        }
        setState({ data, status: RequestStatus.Success, error: null })
      })
      .catch((error: unknown) => {
        if (!isCurrent || isAbortError(error)) {
          return
        }
        setState({
          data: null,
          status: RequestStatus.Error,
          error: getErrorMessage(error),
        })
      })

    return () => {
      isCurrent = false
      controller.abort()
    }
  }, [fetcher, attempt])

  const refetch = useCallback(() => {
    // Safe to set state here: `refetch` is called from an event handler, not
    // from an effect body.
    setState({ data: null, status: RequestStatus.Loading, error: null })
    setAttempt((previous) => previous + 1)
  }, [])

  return {
    data: state.data,
    status: state.status,
    error: state.error,
    isLoading: state.status === RequestStatus.Loading,
    refetch,
  }
}
