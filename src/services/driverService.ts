import {
  DRIVER_SEARCH_DURATION_MS,
  NO_DRIVER_FOUND_RATE,
} from '../constants/app'
import { getAllDrivers } from '../mocks/db'
import { ApiError, ApiErrorCode } from '../types/api'
import type { Coordinates, Driver, RideTypeId } from '../types/booking'
import { getDistanceKm } from '../utils/distance'
import { mockRequest } from './mockApi'
import type { MockRequestOptions } from './mockApi'

/**
 * Mock driver allocation.
 *
 * Allocation picks the *nearest available* driver operating the requested ride
 * type. The search runs for a fixed, visible duration so the UI has a genuine
 * "finding a driver" state, and it can legitimately fail — either because no
 * driver operates that ride type, or because `NO_DRIVER_FOUND_RATE` triggers.
 * That makes NO_DRIVER_FOUND a reachable branch rather than dead code.
 */

/** Drivers matching the ride type that are free to take a booking. */
const findCandidates = (rideTypeId: RideTypeId): readonly Driver[] =>
  getAllDrivers().filter(
    (driver) => driver.rideTypeId === rideTypeId && driver.isAvailable,
  )

/**
 * Picks the driver closest to the pickup point.
 *
 * Returns `null` for an empty candidate list. Uses an explicit reduce rather
 * than `sort()[0]` to avoid copying and re-sorting the whole list to read one
 * element.
 */
const findNearestDriver = (
  candidates: readonly Driver[],
  pickup: Coordinates,
): Driver | null =>
  candidates.reduce<Driver | null>((nearest, candidate) => {
    if (!nearest) {
      return candidate
    }

    const nearestDistance = getDistanceKm(nearest.currentLocation, pickup)
    const candidateDistance = getDistanceKm(candidate.currentLocation, pickup)

    return candidateDistance < nearestDistance ? candidate : nearest
  }, null)

/**
 * Allocates a driver for a ride type at a pickup point.
 *
 * Throws `ApiError(NO_DRIVER_AVAILABLE)` when allocation fails, which the
 * booking flow translates into the trip's NO_DRIVER_FOUND status. A transport
 * failure surfaces as `ApiError(NETWORK_ERROR)` and is retryable — the two are
 * deliberately distinct, because only one of them means "no cab for you".
 */
export const allocateDriver = (
  rideTypeId: RideTypeId,
  pickup: Coordinates,
  options?: MockRequestOptions,
): Promise<Driver> =>
  mockRequest(
    () => {
      // Simulates a genuine "no cabs nearby right now" outcome.
      if (Math.random() < NO_DRIVER_FOUND_RATE) {
        throw new ApiError(
          ApiErrorCode.NoDriverAvailable,
          'No drivers are available nearby right now. Please try again in a moment.',
        )
      }

      const candidates = findCandidates(rideTypeId)
      const driver = findNearestDriver(candidates, pickup)

      if (!driver) {
        throw new ApiError(
          ApiErrorCode.NoDriverAvailable,
          'No drivers are available for this ride type right now.',
        )
      }

      return driver
    },
    {
      // The driver search is a long, deliberately visible operation, so it uses
      // its own duration rather than the standard short API latency.
      latencyMs: DRIVER_SEARCH_DURATION_MS,
      ...options,
    },
  )
