import type { Coordinates } from '../types/booking'

/** Mean radius of the Earth in kilometres, used by the haversine formula. */
const EARTH_RADIUS_KM = 6371

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180

/**
 * Great-circle distance between two points, in kilometres (haversine formula).
 *
 * This is straight-line distance, not road distance — a real app would call a
 * routing API here. It is deterministic and dependency-free, which keeps fare
 * calculation reproducible.
 *
 * Returns 0 if either coordinate is missing or non-finite, so a malformed
 * record can never produce a NaN fare.
 */
export const getDistanceKm = (
  from: Coordinates | null | undefined,
  to: Coordinates | null | undefined,
): number => {
  if (!isValidCoordinates(from) || !isValidCoordinates(to)) {
    return 0
  }

  const latDelta = toRadians(to.latitude - from.latitude)
  const lonDelta = toRadians(to.longitude - from.longitude)

  const a =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(lonDelta / 2) ** 2

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return EARTH_RADIUS_KM * c
}

/** Narrows an unknown/partial value to a usable pair of finite coordinates. */
export const isValidCoordinates = (
  value: Coordinates | null | undefined,
): value is Coordinates =>
  typeof value?.latitude === 'number' &&
  typeof value?.longitude === 'number' &&
  Number.isFinite(value.latitude) &&
  Number.isFinite(value.longitude)
