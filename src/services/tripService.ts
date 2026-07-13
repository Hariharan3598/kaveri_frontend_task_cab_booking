import { MIN_TRIP_DISTANCE_KM } from '../constants/fare'
import {
  findLocationById,
  findRideTypeById,
  findTripById,
  getAllTrips,
  insertTrip,
  updateTrip,
} from '../mocks/db'
import { ApiError, ApiErrorCode } from '../types/api'
import { TripStatus } from '../types/booking'
import type { BookingRequest, Driver, Trip } from '../types/booking'
import { getDistanceKm } from '../utils/distance'
import { calculateFare } from '../utils/fare'
import { canCancelTrip, getCancellationFee, sortTripsByNewest } from '../utils/trip'
import { mockRequest } from './mockApi'
import type { MockRequestOptions } from './mockApi'

/**
 * Trip lifecycle operations.
 *
 * Every state transition a trip can undergo lives here, and each one validates
 * that the transition is legal before applying it. The UI is therefore not the
 * thing enforcing the rules — it only reflects them — so a stale button or a
 * double click cannot drive a trip into an invalid state.
 */

/**
 * Generates a trip id.
 *
 * `crypto.randomUUID` requires a secure context (HTTPS or localhost). The
 * fallback keeps the app working over plain HTTP on a LAN address, which is a
 * common way to test on a phone.
 */
const generateTripId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `trip-${crypto.randomUUID()}`
  }
  return `trip-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/** All trips, newest first. */
export const fetchTrips = (
  options?: MockRequestOptions,
): Promise<readonly Trip[]> =>
  mockRequest(() => sortTripsByNewest(getAllTrips()), options)

/**
 * Validates a booking request and creates a trip in SEARCHING_DRIVER.
 *
 * The fare is calculated once, here, and stored on the trip — the estimate the
 * rider accepted and the fare recorded against the trip are the same object, so
 * they cannot drift.
 *
 * Rejects with `ApiError(VALIDATION_ERROR)` for an unknown location or ride
 * type, for identical pickup and drop, or for a distance below the minimum.
 */
export const createTrip = (
  request: BookingRequest,
  options?: MockRequestOptions,
): Promise<Trip> =>
  mockRequest(() => {
    const pickup = findLocationById(request?.pickupId ?? '')
    const drop = findLocationById(request?.dropId ?? '')

    if (!pickup || !drop) {
      throw new ApiError(
        ApiErrorCode.Validation,
        'Please choose a valid pickup and drop location.',
      )
    }

    if (pickup.id === drop.id) {
      throw new ApiError(
        ApiErrorCode.Validation,
        'Pickup and drop locations must be different.',
      )
    }

    const rideType = findRideTypeById(request.rideTypeId)
    if (!rideType) {
      throw new ApiError(ApiErrorCode.Validation, 'Please choose a valid ride type.')
    }

    const distanceKm = getDistanceKm(pickup.coordinates, drop.coordinates)
    if (distanceKm < MIN_TRIP_DISTANCE_KM) {
      throw new ApiError(
        ApiErrorCode.Validation,
        'Pickup and drop locations are too close to book a ride.',
      )
    }

    const trip: Trip = {
      id: generateTripId(),
      pickup,
      drop,
      rideTypeId: rideType.id,
      rideTypeLabel: rideType.label,
      status: TripStatus.SearchingDriver,
      fare: calculateFare(distanceKm, rideType),
      driver: null,
      createdAt: new Date().toISOString(),
      completedAt: null,
      cancelledAt: null,
      cancellationFee: 0,
    }

    return insertTrip(trip)
  }, options)

/**
 * Attaches an allocated driver to a trip and moves it to DRIVER_ASSIGNED.
 *
 * Only legal while the trip is still SEARCHING_DRIVER: if the rider cancelled
 * during the search, the in-flight allocation must not resurrect the trip. That
 * race is real, because the search takes seconds.
 */
export const assignDriverToTrip = (
  tripId: string,
  driver: Driver,
  options?: MockRequestOptions,
): Promise<Trip> =>
  mockRequest(() => {
    const trip = requireTrip(tripId)

    if (trip.status !== TripStatus.SearchingDriver) {
      throw new ApiError(
        ApiErrorCode.Conflict,
        'This trip is no longer waiting for a driver.',
      )
    }

    return requireUpdate(tripId, {
      status: TripStatus.DriverAssigned,
      driver,
    })
    // Latency is 0: the driver has already been found by driverService, and the
    // rider should not wait a second time to see them.
  }, { latencyMs: 0, failureRate: 0, ...options })

/**
 * Records that allocation failed, moving the trip to NO_DRIVER_FOUND.
 *
 * Silently ignored unless the trip is still searching — if the rider cancelled
 * first, their cancellation wins.
 */
export const markTripNoDriverFound = (
  tripId: string,
  options?: MockRequestOptions,
): Promise<Trip | null> =>
  mockRequest(() => {
    const trip = findTripById(tripId)

    if (!trip || trip.status !== TripStatus.SearchingDriver) {
      return null
    }

    return updateTrip(tripId, { status: TripStatus.NoDriverFound, driver: null })
  }, { latencyMs: 0, failureRate: 0, ...options })

/**
 * Cancels a trip.
 *
 * The cancellation fee is derived from the trip's current status via the shared
 * `getCancellationFee` rule — free while searching, charged once a driver is en
 * route — so the amount charged always matches the amount the confirmation
 * dialog quoted.
 *
 * Rejects with `ApiError(CONFLICT)` if the trip has already started or finished.
 */
export const cancelTrip = (
  tripId: string,
  options?: MockRequestOptions,
): Promise<Trip> =>
  mockRequest(() => {
    const trip = requireTrip(tripId)

    if (!canCancelTrip(trip)) {
      throw new ApiError(
        ApiErrorCode.Conflict,
        'This trip can no longer be cancelled.',
      )
    }

    return requireUpdate(tripId, {
      status: TripStatus.Cancelled,
      cancelledAt: new Date().toISOString(),
      cancellationFee: getCancellationFee(trip),
    })
  }, options)

/**
 * Starts a trip (DRIVER_ASSIGNED -> ON_TRIP). Past this point it cannot be
 * cancelled.
 */
export const startTrip = (
  tripId: string,
  options?: MockRequestOptions,
): Promise<Trip> =>
  mockRequest(() => {
    const trip = requireTrip(tripId)

    if (trip.status !== TripStatus.DriverAssigned) {
      throw new ApiError(ApiErrorCode.Conflict, 'This trip cannot be started.')
    }

    return requireUpdate(tripId, { status: TripStatus.OnTrip })
  }, options)

/** Completes a trip (ON_TRIP -> COMPLETED). */
export const completeTrip = (
  tripId: string,
  options?: MockRequestOptions,
): Promise<Trip> =>
  mockRequest(() => {
    const trip = requireTrip(tripId)

    if (trip.status !== TripStatus.OnTrip) {
      throw new ApiError(ApiErrorCode.Conflict, 'This trip cannot be completed.')
    }

    return requireUpdate(tripId, {
      status: TripStatus.Completed,
      completedAt: new Date().toISOString(),
    })
  }, options)

/* -------------------------------------------------------------------------- */
/* Internal helpers                                                           */
/* -------------------------------------------------------------------------- */

/** Loads a trip or throws NOT_FOUND, so callers never handle a null trip. */
const requireTrip = (tripId: string): Trip => {
  const trip = findTripById(tripId)

  if (!trip) {
    throw new ApiError(ApiErrorCode.NotFound, 'Trip not found.')
  }

  return trip
}

/**
 * Applies an update that has already been validated.
 *
 * `updateTrip` returns null only if the trip vanished between the check and the
 * write, which cannot happen in this single-threaded store — but the type says
 * it can, so it is handled rather than asserted away.
 */
const requireUpdate = (tripId: string, changes: Partial<Trip>): Trip => {
  const updated = updateTrip(tripId, changes)

  if (!updated) {
    throw new ApiError(ApiErrorCode.NotFound, 'Trip not found.')
  }

  return updated
}
