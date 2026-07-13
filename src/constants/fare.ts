/**
 * Fare and cancellation policy.
 *
 * Per-ride-type rates (base fare, per-km, per-minute, surge) deliberately do
 * NOT live here — they live on each ride type in mocks/data/rideTypes.json, so
 * pricing is data-driven. This file holds only the policy values that apply
 * across every ride type.
 */

/** ISO 4217 code used to format every monetary value in the app. */
export const CURRENCY_CODE = 'INR'

/** BCP 47 locale used to format currency, distance, and timestamps. */
export const LOCALE = 'en-IN'

/**
 * Average city speed used to derive trip duration from distance, since there is
 * no live traffic data in a mock environment.
 *
 * duration (minutes) = distance (km) / AVERAGE_SPEED_KMPH * 60
 */
export const AVERAGE_SPEED_KMPH = 24

/**
 * Flat fee charged when a rider cancels *after* a driver has been assigned,
 * compensating the driver for travelling to the pickup point.
 *
 * Cancelling while still searching for a driver is always free.
 */
export const CANCELLATION_FEE = 30

/** Money is rounded to this many decimal places before being displayed or stored. */
export const FARE_DECIMAL_PLACES = 2

/** Distances below this are treated as invalid (pickup and drop are effectively the same point). */
export const MIN_TRIP_DISTANCE_KM = 0.1
