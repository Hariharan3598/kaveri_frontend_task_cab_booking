import { createContext } from 'react'
import type { BookingRequest, Trip } from '../types/booking'
import type { TripState } from './tripReducer'

/**
 * The shared trip store.
 *
 * Booking and history both read and write trips, so trip state lives here
 * rather than being duplicated in each page. Components never call the trip
 * service directly — they dispatch through these actions, which keeps every
 * write to a trip going through one validated path.
 */
export interface TripContextValue {
  readonly state: TripState
  /** The trip currently being booked, or `null`. Derived from `state`. */
  readonly activeTrip: Trip | null
  /** Loads trip history. Safe to call more than once. */
  readonly loadTrips: () => Promise<void>
  /** Creates a trip and allocates a driver for it. */
  readonly bookRide: (request: BookingRequest) => Promise<void>
  /**
   * Re-runs the driver search for a trip still in SEARCHING_DRIVER, after the
   * previous search failed for a transient reason.
   */
  readonly retryAllocation: (tripId: string) => Promise<void>
  /** Cancels a trip, applying the cancellation fee its status dictates. */
  readonly cancelRide: (tripId: string) => Promise<void>
  /** Starts an assigned trip (DRIVER_ASSIGNED -> ON_TRIP). */
  readonly startRide: (tripId: string) => Promise<void>
  /** Completes a running trip (ON_TRIP -> COMPLETED). */
  readonly completeRide: (tripId: string) => Promise<void>
  /** Clears the booking flow so the rider can book again. */
  readonly resetBooking: () => void
}

/**
 * Defaults to `null` rather than a stub value, so `useTrips` can throw a clear
 * error when a component is rendered outside the provider instead of silently
 * operating on empty state.
 */
export const TripContext = createContext<TripContextValue | null>(null)
