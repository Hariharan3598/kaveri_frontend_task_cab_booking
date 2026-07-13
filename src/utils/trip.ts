import { CANCELLATION_FEE } from '../constants/fare'
import { TripStatus } from '../types/booking'
import type { Trip } from '../types/booking'

/**
 * Trip lifecycle rules — the single source of truth for what may happen to a
 * trip in a given state. The cancel dialog, the reducer, and the trip service
 * all read these, so the rule cannot drift between UI and data.
 */

/** Statuses in which a trip is still running and cannot be re-booked over. */
const ACTIVE_STATUSES: readonly TripStatus[] = [
  TripStatus.SearchingDriver,
  TripStatus.DriverAssigned,
  TripStatus.OnTrip,
]

/** Statuses in which a rider may still cancel. Once the trip starts, they may not. */
const CANCELLABLE_STATUSES: readonly TripStatus[] = [
  TripStatus.SearchingDriver,
  TripStatus.DriverAssigned,
]

/** True while the trip is in progress (searching, assigned, or under way). */
export const isTripActive = (trip: Trip | null | undefined): boolean =>
  trip ? ACTIVE_STATUSES.includes(trip.status) : false

/** True when the trip has reached a terminal state. */
export const isTripTerminal = (trip: Trip | null | undefined): boolean =>
  trip ? !ACTIVE_STATUSES.includes(trip.status) : false

/**
 * True when the rider is still allowed to cancel.
 *
 * Cancellation is permitted while searching for a driver and after one is
 * assigned, but not once the trip has started (ON_TRIP) or already finished.
 */
export const canCancelTrip = (trip: Trip | null | undefined): boolean =>
  trip ? CANCELLABLE_STATUSES.includes(trip.status) : false

/** True when an assigned trip may be started (DRIVER_ASSIGNED -> ON_TRIP). */
export const canStartTrip = (trip: Trip | null | undefined): boolean =>
  trip?.status === TripStatus.DriverAssigned

/** True when a running trip may be completed (ON_TRIP -> COMPLETED). */
export const canCompleteTrip = (trip: Trip | null | undefined): boolean =>
  trip?.status === TripStatus.OnTrip

/** True when the driver search may be re-run for this trip. */
export const canRetryDriverSearch = (trip: Trip | null | undefined): boolean =>
  trip?.status === TripStatus.SearchingDriver

/**
 * The fee the rider would pay to cancel this trip right now.
 *
 * Free while still searching for a driver. Once a driver has been assigned and
 * is en route to the pickup point, the flat cancellation fee applies.
 *
 * Returns 0 for any trip that cannot be cancelled, so callers never display a
 * fee for an action that is not offered.
 */
export const getCancellationFee = (trip: Trip | null | undefined): number => {
  if (!canCancelTrip(trip)) {
    return 0
  }
  return trip?.status === TripStatus.DriverAssigned ? CANCELLATION_FEE : 0
}

/** Human-readable label for each status, used by badges and history rows. */
export const TRIP_STATUS_LABEL: Readonly<Record<TripStatus, string>> = {
  [TripStatus.SearchingDriver]: 'Finding a driver',
  [TripStatus.DriverAssigned]: 'Driver assigned',
  [TripStatus.OnTrip]: 'On trip',
  [TripStatus.Completed]: 'Completed',
  [TripStatus.Cancelled]: 'Cancelled',
  [TripStatus.NoDriverFound]: 'No driver found',
}

/**
 * Semantic tone for each status, so badge colours are derived from the status
 * rather than hardcoded at each call site.
 */
export const TRIP_STATUS_TONE: Readonly<
  Record<TripStatus, 'info' | 'success' | 'danger' | 'neutral'>
> = {
  [TripStatus.SearchingDriver]: 'info',
  [TripStatus.DriverAssigned]: 'info',
  [TripStatus.OnTrip]: 'info',
  [TripStatus.Completed]: 'success',
  [TripStatus.Cancelled]: 'danger',
  [TripStatus.NoDriverFound]: 'neutral',
}

/** Sorts trips newest-first. Defensive against unparseable timestamps. */
export const sortTripsByNewest = (trips: readonly Trip[]): Trip[] =>
  [...trips].sort((a, b) => {
    const aTime = Date.parse(a?.createdAt ?? '')
    const bTime = Date.parse(b?.createdAt ?? '')
    return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime)
  })
