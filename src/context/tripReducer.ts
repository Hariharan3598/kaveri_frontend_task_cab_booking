import type { Trip } from '../types/booking'
import { sortTripsByNewest } from '../utils/trip'

/**
 * Trip state and its reducer.
 *
 * Kept as a pure module — no React, no services, no I/O — so every state
 * transition in the app is a single testable function of (state, action).
 */

/** Lifecycle of any async operation, so loading/error handling is uniform. */
export const RequestStatus = {
  Idle: 'IDLE',
  Loading: 'LOADING',
  Success: 'SUCCESS',
  Error: 'ERROR',
} as const

export type RequestStatus = (typeof RequestStatus)[keyof typeof RequestStatus]

export interface TripState {
  /** All trips, newest first. The single source of truth for booking and history. */
  readonly trips: readonly Trip[]
  /** Status of the initial trip-history load. */
  readonly listStatus: RequestStatus
  readonly listError: string | null
  /** Status of an in-flight booking (create + driver allocation). */
  readonly bookingStatus: RequestStatus
  readonly bookingError: string | null
  /**
   * True when the booking failed for a transient reason (a transport error) and
   * the trip is still SEARCHING_DRIVER, so the rider can retry the driver
   * search rather than re-booking from scratch.
   */
  readonly canRetryAllocation: boolean
  /** The trip currently being booked or allocated a driver, if any. */
  readonly activeTripId: string | null
  /**
   * The trip with an in-flight action (cancel, start, or complete), so only that
   * row shows a spinner rather than the whole list.
   */
  readonly pendingTripId: string | null
  readonly actionError: string | null
}

export const initialTripState: TripState = {
  trips: [],
  listStatus: RequestStatus.Idle,
  listError: null,
  bookingStatus: RequestStatus.Idle,
  bookingError: null,
  canRetryAllocation: false,
  activeTripId: null,
  pendingTripId: null,
  actionError: null,
}

export type TripAction =
  | { type: 'trips/loadStart' }
  | { type: 'trips/loadSuccess'; trips: readonly Trip[] }
  | { type: 'trips/loadError'; error: string }
  | { type: 'booking/start' }
  | { type: 'booking/created'; trip: Trip }
  | { type: 'booking/settled' }
  | { type: 'booking/error'; error: string; canRetryAllocation: boolean }
  | { type: 'booking/reset' }
  | { type: 'allocation/retryStart'; tripId: string }
  | { type: 'trip/upsert'; trip: Trip }
  | { type: 'action/start'; tripId: string }
  | { type: 'action/error'; error: string }
  | { type: 'action/settled' }

/**
 * Inserts or replaces a trip, keeping the list newest-first.
 *
 * Written as replace-or-prepend rather than "push if new" so that an update
 * arriving for a trip already in the list cannot duplicate it — which is what
 * happens when a booking's create and driver-assignment events both land.
 */
const upsertTrip = (trips: readonly Trip[], trip: Trip): readonly Trip[] => {
  const exists = trips.some((existing) => existing.id === trip.id)

  const next = exists
    ? trips.map((existing) => (existing.id === trip.id ? trip : existing))
    : [trip, ...trips]

  return sortTripsByNewest(next)
}

export const tripReducer = (state: TripState, action: TripAction): TripState => {
  switch (action.type) {
    case 'trips/loadStart':
      return { ...state, listStatus: RequestStatus.Loading, listError: null }

    case 'trips/loadSuccess':
      return {
        ...state,
        listStatus: RequestStatus.Success,
        listError: null,
        trips: sortTripsByNewest(action.trips),
      }

    case 'trips/loadError':
      return {
        ...state,
        listStatus: RequestStatus.Error,
        listError: action.error,
      }

    case 'booking/start':
      return {
        ...state,
        bookingStatus: RequestStatus.Loading,
        bookingError: null,
        canRetryAllocation: false,
        activeTripId: null,
      }

    case 'booking/created':
      // The trip exists and is searching for a driver. Booking stays in
      // LOADING until allocation settles, so the UI keeps showing the search.
      return {
        ...state,
        trips: upsertTrip(state.trips, action.trip),
        activeTripId: action.trip.id,
      }

    case 'allocation/retryStart':
      // Re-running the driver search for a trip that already exists and is
      // still SEARCHING_DRIVER. The trip is not recreated.
      return {
        ...state,
        bookingStatus: RequestStatus.Loading,
        bookingError: null,
        canRetryAllocation: false,
        activeTripId: action.tripId,
      }

    case 'booking/settled':
      return {
        ...state,
        bookingStatus: RequestStatus.Success,
        bookingError: null,
        canRetryAllocation: false,
      }

    case 'booking/error':
      return {
        ...state,
        bookingStatus: RequestStatus.Error,
        bookingError: action.error,
        canRetryAllocation: action.canRetryAllocation,
      }

    case 'booking/reset':
      return {
        ...state,
        bookingStatus: RequestStatus.Idle,
        bookingError: null,
        canRetryAllocation: false,
        activeTripId: null,
      }

    case 'trip/upsert':
      return { ...state, trips: upsertTrip(state.trips, action.trip) }

    case 'action/start':
      return { ...state, pendingTripId: action.tripId, actionError: null }

    case 'action/error':
      return { ...state, pendingTripId: null, actionError: action.error }

    case 'action/settled':
      return { ...state, pendingTripId: null, actionError: null }

    default:
      return state
  }
}
