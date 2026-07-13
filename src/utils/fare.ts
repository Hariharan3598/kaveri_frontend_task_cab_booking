import { AVERAGE_SPEED_KMPH, FARE_DECIMAL_PLACES } from '../constants/fare'
import type { FareBreakdown, RideType } from '../types/booking'

/**
 * Rounds a monetary amount to the configured precision.
 *
 * Uses epsilon correction so that values such as 1.005 round up rather than
 * down, which naive `Math.round(x * 100) / 100` gets wrong due to floating
 * point representation.
 */
export const roundMoney = (amount: number): number => {
  if (!Number.isFinite(amount)) {
    return 0
  }
  const factor = 10 ** FARE_DECIMAL_PLACES
  return Math.round((amount + Number.EPSILON) * factor) / factor
}

/**
 * Estimates trip duration from distance, since a mock environment has no live
 * traffic data. Rounded up to the next whole minute.
 */
export const estimateDurationMinutes = (distanceKm: number): number => {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    return 0
  }
  return Math.ceil((distanceKm / AVERAGE_SPEED_KMPH) * 60)
}

/**
 * Produces an itemised fare for a trip.
 *
 * total = max(
 *   (baseFare + distance × perKmRate + duration × perMinuteRate) × surgeMultiplier,
 *   minimumFare
 * )
 *
 * Pure and deterministic: the same inputs always yield the same breakdown. The
 * result is calculated once and stored on the trip, so the estimate the rider
 * accepts and the fare recorded in history can never disagree.
 *
 * Guards against a missing ride type and against negative or non-finite
 * distances by falling back to a zeroed breakdown, so the UI can never render
 * `NaN` or a negative fare.
 */
export const calculateFare = (
  distanceKm: number,
  rideType: RideType | null | undefined,
): FareBreakdown => {
  const safeDistanceKm =
    Number.isFinite(distanceKm) && distanceKm > 0 ? distanceKm : 0
  const durationMinutes = estimateDurationMinutes(safeDistanceKm)

  if (!rideType || safeDistanceKm === 0) {
    return createEmptyFare(safeDistanceKm, durationMinutes)
  }

  const surgeMultiplier =
    Number.isFinite(rideType.surgeMultiplier) && rideType.surgeMultiplier > 0
      ? rideType.surgeMultiplier
      : 1

  const baseFare = roundMoney(rideType.baseFare ?? 0)
  const distanceFare = roundMoney(safeDistanceKm * (rideType.perKmRate ?? 0))
  const timeFare = roundMoney(durationMinutes * (rideType.perMinuteRate ?? 0))

  const subtotal = roundMoney(baseFare + distanceFare + timeFare)
  const surgedTotal = roundMoney(subtotal * surgeMultiplier)
  const surgeAmount = roundMoney(surgedTotal - subtotal)

  const minimumFare = rideType.minimumFare ?? 0
  const minimumFareApplied = surgedTotal < minimumFare
  const total = roundMoney(Math.max(surgedTotal, minimumFare))

  return {
    baseFare,
    distanceFare,
    timeFare,
    subtotal,
    surgeMultiplier,
    surgeAmount,
    total,
    minimumFareApplied,
    distanceKm: roundMoney(safeDistanceKm),
    durationMinutes,
  }
}

/** A zeroed breakdown, used when a fare cannot be calculated. */
const createEmptyFare = (
  distanceKm: number,
  durationMinutes: number,
): FareBreakdown => ({
  baseFare: 0,
  distanceFare: 0,
  timeFare: 0,
  subtotal: 0,
  surgeMultiplier: 1,
  surgeAmount: 0,
  total: 0,
  minimumFareApplied: false,
  distanceKm: roundMoney(distanceKm),
  durationMinutes,
})
