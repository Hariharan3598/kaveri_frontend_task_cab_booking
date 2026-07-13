/**
 * Application-wide configuration for the mock backend and local persistence.
 *
 * Every value here exists so that the app exercises real loading, error, and
 * empty states instead of resolving instantly and hiding them.
 */

/** Simulated network latency for a mock API call, in milliseconds. */
export const MOCK_LATENCY_MIN_MS = 300
export const MOCK_LATENCY_MAX_MS = 800

/**
 * Probability (0–1) that a mock API call fails with a network error.
 *
 * Defaults to 0 so the app behaves predictably. The error and retry states are
 * fully implemented and are reachable by raising this value — set it to, say,
 * 0.3 to see the retry flows.
 *
 * Note that it compounds: opening the app issues three calls (trips, locations,
 * ride types), so the chance of *something* failing on first paint is roughly
 * three times this number.
 */
export const MOCK_FAILURE_RATE = 0

/** How long the mock driver search runs before returning a result, in milliseconds. */
export const DRIVER_SEARCH_DURATION_MS = 2500

/**
 * Probability (0–1) that a driver search finds no driver, even when one is
 * available. Makes the NO_DRIVER_FOUND branch reachable on demand.
 */
export const NO_DRIVER_FOUND_RATE = 0.1

/** localStorage key under which trip history is persisted. */
export const TRIPS_STORAGE_KEY = 'cab-booking:trips'

/** Schema version for persisted data, so a future format change can be migrated or discarded safely. */
export const STORAGE_SCHEMA_VERSION = 1

/** Product name. Defined once so the header, title, and copy cannot disagree. */
export const APP_NAME = 'Wayfare'

/** Route paths, referenced by the router and by every navigation link. */
export const ROUTES = {
  book: '/',
  history: '/history',
} as const
