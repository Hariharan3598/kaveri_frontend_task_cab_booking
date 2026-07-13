/**
 * Core domain types for the cab booking application.
 *
 * `enum` is intentionally not used: the project enables `erasableSyntaxOnly`
 * in tsconfig.app.json, which forbids enums. The `as const` object + derived
 * union pattern below is the erasable-safe equivalent and gives the same
 * exhaustiveness checking and autocomplete with no runtime cost.
 */

/** Geographic point used for distance calculation and driver allocation. */
export interface Coordinates {
  readonly latitude: number
  readonly longitude: number
}

/**
 * A pickup or drop point.
 *
 * Named `RideLocation` rather than `Location` to avoid shadowing the DOM's
 * global `Location` type, which would make errors confusing to read.
 */
export interface RideLocation {
  readonly id: string
  readonly name: string
  readonly address: string
  readonly coordinates: Coordinates
}

/** Identifies a class of vehicle. Values match the `id` field in rideTypes.json. */
export const RideTypeId = {
  Auto: 'AUTO',
  Mini: 'MINI',
  Sedan: 'SEDAN',
  Suv: 'SUV',
} as const

export type RideTypeId = (typeof RideTypeId)[keyof typeof RideTypeId]

/**
 * A bookable class of vehicle, including the pricing rules used to fare it.
 *
 * Rates live on the ride type (i.e. in data) rather than in code so that
 * pricing can change without touching the fare calculator.
 */
export interface RideType {
  readonly id: RideTypeId
  readonly label: string
  readonly description: string
  /** Maximum number of passengers. */
  readonly capacity: number
  /** Flat fare applied to every trip of this type, in the app's base currency. */
  readonly baseFare: number
  readonly perKmRate: number
  readonly perMinuteRate: number
  /** Fare floor. A trip of this type never costs less than this. */
  readonly minimumFare: number
  /** Demand multiplier applied to the subtotal. `1` means no surge. */
  readonly surgeMultiplier: number
  /** Typical wait time for a driver of this type, shown during booking. */
  readonly etaMinutes: number
}

export interface Vehicle {
  readonly model: string
  readonly plateNumber: string
  readonly color: string
}

export interface Driver {
  readonly id: string
  readonly name: string
  readonly phone: string
  /** Average rating out of 5. */
  readonly rating: number
  readonly vehicle: Vehicle
  /** The class of vehicle this driver operates; must match the booked ride type. */
  readonly rideTypeId: RideTypeId
  readonly isAvailable: boolean
  /** Where the driver is right now, used to pick the nearest one. */
  readonly currentLocation: Coordinates
}

/**
 * Lifecycle of a trip.
 *
 * Happy path:  SEARCHING_DRIVER -> DRIVER_ASSIGNED -> ON_TRIP -> COMPLETED
 * Branches:    SEARCHING_DRIVER -> NO_DRIVER_FOUND  (allocation failed)
 *              SEARCHING_DRIVER | DRIVER_ASSIGNED -> CANCELLED  (user cancelled)
 *
 * A trip cannot be cancelled once it reaches ON_TRIP.
 */
export const TripStatus = {
  SearchingDriver: 'SEARCHING_DRIVER',
  DriverAssigned: 'DRIVER_ASSIGNED',
  OnTrip: 'ON_TRIP',
  Completed: 'COMPLETED',
  Cancelled: 'CANCELLED',
  NoDriverFound: 'NO_DRIVER_FOUND',
} as const

export type TripStatus = (typeof TripStatus)[keyof typeof TripStatus]

/**
 * An itemised fare. Produced once by `calculateFare` and then stored on the
 * trip, so the estimate the rider was shown and the fare that is recorded can
 * never drift apart.
 */
export interface FareBreakdown {
  readonly baseFare: number
  readonly distanceFare: number
  readonly timeFare: number
  /** baseFare + distanceFare + timeFare, before surge. */
  readonly subtotal: number
  readonly surgeMultiplier: number
  /** The extra amount added by surge. `0` when surgeMultiplier is 1. */
  readonly surgeAmount: number
  /** Final payable amount, after surge and the minimum-fare floor. */
  readonly total: number
  /** True when the minimum-fare floor raised the total above the calculated amount. */
  readonly minimumFareApplied: boolean
  readonly distanceKm: number
  readonly durationMinutes: number
}

export interface Trip {
  readonly id: string
  readonly pickup: RideLocation
  readonly drop: RideLocation
  readonly rideTypeId: RideTypeId
  /** Denormalised so history renders correctly even if a ride type is later removed. */
  readonly rideTypeLabel: string
  readonly status: TripStatus
  readonly fare: FareBreakdown
  /** Null until a driver is allocated, and on trips where allocation failed. */
  readonly driver: Driver | null
  /** ISO 8601 timestamp. */
  readonly createdAt: string
  readonly completedAt: string | null
  readonly cancelledAt: string | null
  /** Charged only when cancelling after a driver was assigned; otherwise 0. */
  readonly cancellationFee: number
}

/** The user's booking selection, before it becomes a Trip. */
export interface BookingRequest {
  readonly pickupId: string
  readonly dropId: string
  readonly rideTypeId: RideTypeId
}
