import { CANCELLATION_FEE } from '../constants/fare'
import { TRIPS_STORAGE_KEY } from '../constants/app'
import { readFromStorage, writeToStorage } from '../services/storage'
import { RideTypeId, TripStatus } from '../types/booking'
import type { Driver, RideLocation, RideType, Trip } from '../types/booking'
import { getDistanceKm } from '../utils/distance'
import { calculateFare } from '../utils/fare'
import driversJson from './data/drivers.json'
import locationsJson from './data/locations.json'
import rideTypesJson from './data/rideTypes.json'
import tripSeedsJson from './data/trips.json'

/**
 * In-memory data store standing in for a backend.
 *
 * This module is the mock "server": it owns the trip records and persists them
 * to localStorage. Nothing outside `services/` may import it — components and
 * hooks go through the service layer, exactly as they would with a real API.
 * That keeps the swap to a real backend confined to `services/`.
 */

/** Shape of a row in trips.json. */
interface TripSeed {
  readonly id: string
  readonly pickupId: string
  readonly dropId: string
  readonly rideTypeId: string
  readonly status: string
  readonly driverId: string | null
  readonly createdAtMinutesAgo: number
}

const MINUTE_IN_MS = 60_000

/* -------------------------------------------------------------------------- */
/* Boundary validation                                                        */
/* -------------------------------------------------------------------------- */

/*
 * JSON imports are typed structurally by TypeScript, so a field declared as the
 * union `RideTypeId` arrives as a plain `string`. Rather than asserting the type
 * away with `as`, the raw rows are validated here and invalid ones are dropped.
 * This is the only place untyped data enters the app.
 */

const RIDE_TYPE_IDS: readonly string[] = Object.values(RideTypeId)
const TRIP_STATUSES: readonly string[] = Object.values(TripStatus)

const isRideTypeId = (value: string): value is RideTypeId =>
  RIDE_TYPE_IDS.includes(value)

const isTripStatus = (value: string): value is TripStatus =>
  TRIP_STATUSES.includes(value)

const rideTypes: readonly RideType[] = rideTypesJson.flatMap((rideType) =>
  isRideTypeId(rideType.id) ? [{ ...rideType, id: rideType.id }] : [],
)

const locations: readonly RideLocation[] = locationsJson

const drivers: readonly Driver[] = driversJson.flatMap((driver) =>
  isRideTypeId(driver.rideTypeId) ? [{ ...driver, rideTypeId: driver.rideTypeId }] : [],
)

/* -------------------------------------------------------------------------- */
/* Lookups                                                                    */
/* -------------------------------------------------------------------------- */

const locationsById = new Map(locations.map((location) => [location.id, location]))
const rideTypesById = new Map(rideTypes.map((rideType) => [rideType.id, rideType]))
const driversById = new Map(drivers.map((driver) => [driver.id, driver]))

export const findLocationById = (id: string): RideLocation | null =>
  locationsById.get(id) ?? null

export const findRideTypeById = (id: RideTypeId): RideType | null =>
  rideTypesById.get(id) ?? null

export const findDriverById = (id: string): Driver | null =>
  driversById.get(id) ?? null

export const getAllLocations = (): readonly RideLocation[] => locations

export const getAllRideTypes = (): readonly RideType[] => rideTypes

export const getAllDrivers = (): readonly Driver[] => drivers

/* -------------------------------------------------------------------------- */
/* Trip seeding                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Turns a seed row into a full trip.
 *
 * Fares are computed with the same `calculateFare` used by live bookings rather
 * than being hardcoded in JSON, so seeded history can never disagree with the
 * app's own pricing. Timestamps are relative (`createdAtMinutesAgo`) so the
 * seed data never goes stale.
 *
 * Returns `null` for a seed row that references a missing location, ride type,
 * or status, so one bad row cannot take down the whole history.
 */
const buildTripFromSeed = (seed: TripSeed, now: number): Trip | null => {
  const pickup = findLocationById(seed.pickupId)
  const drop = findLocationById(seed.dropId)

  if (!pickup || !drop) {
    return null
  }
  if (!isRideTypeId(seed.rideTypeId) || !isTripStatus(seed.status)) {
    return null
  }

  const rideType = findRideTypeById(seed.rideTypeId)
  if (!rideType) {
    return null
  }

  const distanceKm = getDistanceKm(pickup.coordinates, drop.coordinates)
  const fare = calculateFare(distanceKm, rideType)

  const createdAtMs = now - seed.createdAtMinutesAgo * MINUTE_IN_MS
  const createdAt = new Date(createdAtMs).toISOString()

  const driver = seed.driverId ? findDriverById(seed.driverId) : null

  const completedAt =
    seed.status === TripStatus.Completed
      ? new Date(createdAtMs + fare.durationMinutes * MINUTE_IN_MS).toISOString()
      : null

  const cancelledAt =
    seed.status === TripStatus.Cancelled
      ? new Date(createdAtMs + 2 * MINUTE_IN_MS).toISOString()
      : null

  // A cancellation only incurs a fee if a driver had already been assigned.
  const cancellationFee =
    seed.status === TripStatus.Cancelled && driver ? CANCELLATION_FEE : 0

  return {
    id: seed.id,
    pickup,
    drop,
    rideTypeId: rideType.id,
    rideTypeLabel: rideType.label,
    status: seed.status,
    fare,
    driver,
    createdAt,
    completedAt,
    cancelledAt,
    cancellationFee,
  }
}

const buildSeedTrips = (): Trip[] => {
  const now = Date.now()
  return (tripSeedsJson as readonly TripSeed[]).flatMap((seed) => {
    const trip = buildTripFromSeed(seed, now)
    return trip ? [trip] : []
  })
}

/* -------------------------------------------------------------------------- */
/* Trip store                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Trips are hydrated from localStorage on first load and fall back to the JSON
 * seed data for a first-time visitor. Persistence failures are non-fatal — the
 * store simply stays in memory for the session.
 */
let trips: Trip[] = readFromStorage<Trip[]>(TRIPS_STORAGE_KEY) ?? buildSeedTrips()

const persist = (): void => {
  writeToStorage(TRIPS_STORAGE_KEY, trips)
}

export const getAllTrips = (): readonly Trip[] => trips

export const findTripById = (id: string): Trip | null =>
  trips.find((trip) => trip.id === id) ?? null

/** Adds a new trip and persists. Newest trips are kept at the head of the list. */
export const insertTrip = (trip: Trip): Trip => {
  trips = [trip, ...trips]
  persist()
  return trip
}

/**
 * Applies a partial update to a trip and persists.
 *
 * Returns `null` if the trip does not exist, letting the caller decide whether
 * that is an error rather than silently creating a record.
 */
export const updateTrip = (id: string, changes: Partial<Trip>): Trip | null => {
  const index = trips.findIndex((trip) => trip.id === id)
  const existing = trips[index]

  if (index === -1 || !existing) {
    return null
  }

  const updated: Trip = { ...existing, ...changes, id: existing.id }
  trips = [...trips.slice(0, index), updated, ...trips.slice(index + 1)]
  persist()

  return updated
}
