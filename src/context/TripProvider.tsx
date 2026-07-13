import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import type { ReactNode } from 'react'
import { allocateDriver } from '../services/driverService'
import { isAbortError } from '../services/mockApi'
import {
  assignDriverToTrip,
  cancelTrip,
  completeTrip,
  createTrip,
  fetchTrips,
  markTripNoDriverFound,
  startTrip,
} from '../services/tripService'
import { ApiErrorCode, getErrorMessage, isApiError } from '../types/api'
import { TripStatus } from '../types/booking'
import type { BookingRequest, Trip } from '../types/booking'
import { TripContext } from './tripContext'
import type { TripContextValue } from './tripContext'
import { initialTripState, tripReducer } from './tripReducer'

interface TripProviderProps {
  readonly children: ReactNode
}

/**
 * Owns all trip state and orchestrates the booking flow.
 *
 * The booking flow is two sequential service calls — create the trip, then
 * allocate a driver — and it is orchestrated here rather than in a component so
 * that navigating away mid-search does not abandon the trip in a half-booked
 * state.
 */
export const TripProvider = ({ children }: TripProviderProps) => {
  const [state, dispatch] = useReducer(tripReducer, initialTripState)

  /**
   * Aborts in-flight requests when the provider unmounts, so a late response
   * cannot dispatch into an unmounted tree.
   */
  const abortControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    abortControllerRef.current = controller

    return () => {
      controller.abort()
    }
  }, [])

  const loadTrips = useCallback(async (): Promise<void> => {
    dispatch({ type: 'trips/loadStart' })

    try {
      const trips = await fetchTrips({
        signal: abortControllerRef.current?.signal,
      })
      dispatch({ type: 'trips/loadSuccess', trips })
    } catch (error) {
      if (isAbortError(error)) {
        return
      }
      dispatch({ type: 'trips/loadError', error: getErrorMessage(error) })
    }
  }, [])

  /** Moves a trip to the terminal NO_DRIVER_FOUND state after a failed search. */
  const endTripWithNoDriver = useCallback(
    async (
      tripId: string,
      message: string,
      signal: AbortSignal | undefined,
    ): Promise<void> => {
      try {
        const updated = await markTripNoDriverFound(tripId, { signal })
        if (updated) {
          dispatch({ type: 'trip/upsert', trip: updated })
        }
      } catch (error) {
        if (isAbortError(error)) {
          return
        }
        // Swallowed deliberately: the rider is about to be shown the original
        // failure, and a secondary bookkeeping error would only obscure it.
      }

      dispatch({ type: 'booking/error', error: message, canRetryAllocation: false })
    },
    [],
  )

  /**
   * Runs the driver search for a trip that already exists and is
   * SEARCHING_DRIVER, then attaches the driver to it.
   *
   * Shared by the initial booking and by a retry, so the two cannot drift apart.
   *
   * Failure is deliberately split in two:
   *
   *  - NO_DRIVER_AVAILABLE is a real answer — there is no cab. The trip moves to
   *    the terminal NO_DRIVER_FOUND state and the rider books again.
   *  - A transport error is *not* an answer. The trip stays SEARCHING_DRIVER and
   *    the rider is offered a retry, so a dropped connection is never reported
   *    as "no drivers available". The trip is still cancellable throughout, so
   *    they are never trapped in the searching state.
   */
  const runAllocation = useCallback(
    async (trip: Trip, signal: AbortSignal | undefined): Promise<void> => {
      try {
        const driver = await allocateDriver(trip.rideTypeId, trip.pickup.coordinates, {
          signal,
        })
        const assigned = await assignDriverToTrip(trip.id, driver, { signal })

        dispatch({ type: 'trip/upsert', trip: assigned })
        dispatch({ type: 'booking/settled' })
      } catch (error) {
        if (isAbortError(error)) {
          return
        }

        // The rider cancelled while the search was running. Their cancellation
        // has already been applied and wins — do not overwrite it.
        if (isApiError(error) && error.code === ApiErrorCode.Conflict) {
          dispatch({ type: 'booking/reset' })
          return
        }

        const message = getErrorMessage(error)

        if (isApiError(error) && error.code === ApiErrorCode.NoDriverAvailable) {
          await endTripWithNoDriver(trip.id, message, signal)
          return
        }

        // Transport error: leave the trip searching and let the rider retry.
        dispatch({ type: 'booking/error', error: message, canRetryAllocation: true })
      }
    },
    [endTripWithNoDriver],
  )

  const bookRide = useCallback(
    async (request: BookingRequest): Promise<void> => {
      dispatch({ type: 'booking/start' })

      const signal = abortControllerRef.current?.signal

      let trip: Trip
      try {
        trip = await createTrip(request, { signal })
        dispatch({ type: 'booking/created', trip })
      } catch (error) {
        if (isAbortError(error)) {
          return
        }
        // The trip was never created, so there is nothing to retry the search
        // for — the rider resubmits the form.
        dispatch({
          type: 'booking/error',
          error: getErrorMessage(error),
          canRetryAllocation: false,
        })
        return
      }

      await runAllocation(trip, signal)
    },
    [runAllocation],
  )

  /**
   * Re-runs the driver search for a trip whose previous search failed for a
   * transient reason. Refuses to run unless the trip is still searching, so a
   * stale retry button cannot re-allocate a cancelled or assigned trip.
   */
  const retryAllocation = useCallback(
    async (tripId: string): Promise<void> => {
      const trip = state.trips.find((candidate) => candidate.id === tripId)

      if (!trip || trip.status !== TripStatus.SearchingDriver) {
        return
      }

      dispatch({ type: 'allocation/retryStart', tripId })
      await runAllocation(trip, abortControllerRef.current?.signal)
    },
    [runAllocation, state.trips],
  )

  /**
   * Runs a trip lifecycle action (cancel, start, complete) with shared pending
   * and error handling, so the three do not each reimplement it.
   */
  const runTripAction = useCallback(
    async (
      tripId: string,
      action: (id: string, options: { signal?: AbortSignal }) => Promise<Trip>,
    ): Promise<void> => {
      dispatch({ type: 'action/start', tripId })

      try {
        const updated = await action(tripId, {
          signal: abortControllerRef.current?.signal,
        })

        dispatch({ type: 'trip/upsert', trip: updated })
        dispatch({ type: 'action/settled' })
      } catch (error) {
        if (isAbortError(error)) {
          return
        }
        dispatch({ type: 'action/error', error: getErrorMessage(error) })
      }
    },
    [],
  )

  const cancelRide = useCallback(
    (tripId: string): Promise<void> => runTripAction(tripId, cancelTrip),
    [runTripAction],
  )

  const startRide = useCallback(
    (tripId: string): Promise<void> => runTripAction(tripId, startTrip),
    [runTripAction],
  )

  const completeRide = useCallback(
    (tripId: string): Promise<void> => runTripAction(tripId, completeTrip),
    [runTripAction],
  )

  const resetBooking = useCallback((): void => {
    dispatch({ type: 'booking/reset' })
  }, [])

  /**
   * Hydrates trip history once, at app start.
   *
   * Loaded here rather than on the history page so that a trip still running
   * from a previous session is present everywhere — it must be cancellable and
   * completable from history after a reload, not stranded.
   */
  useEffect(() => {
    void loadTrips()
  }, [loadTrips])

  const activeTrip = useMemo<Trip | null>(
    () =>
      state.activeTripId
        ? (state.trips.find((trip) => trip.id === state.activeTripId) ?? null)
        : null,
    [state.activeTripId, state.trips],
  )

  const value = useMemo<TripContextValue>(
    () => ({
      state,
      activeTrip,
      loadTrips,
      bookRide,
      retryAllocation,
      cancelRide,
      startRide,
      completeRide,
      resetBooking,
    }),
    [
      state,
      activeTrip,
      loadTrips,
      bookRide,
      retryAllocation,
      cancelRide,
      startRide,
      completeRide,
      resetBooking,
    ],
  )

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>
}
