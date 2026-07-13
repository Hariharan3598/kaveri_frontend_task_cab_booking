import { useCallback } from 'react'
import { fetchLocations, fetchRideTypes } from '../services/locationService'
import type { RideLocation, RideType } from '../types/booking'
import { useAsync } from './useAsync'
import type { AsyncState } from './useAsync'

export interface BookingOptions {
  readonly locations: readonly RideLocation[]
  readonly rideTypes: readonly RideType[]
}

/**
 * Loads the reference data the booking form needs: selectable locations and
 * bookable ride types.
 *
 * The two requests are issued in parallel rather than sequentially, so the form
 * is ready after one round trip rather than two. They are exposed as a single
 * async state because the form cannot be used until both have arrived — showing
 * a half-populated form would let the rider pick a route with no ride type.
 */
export const useBookingOptions = (): AsyncState<BookingOptions> => {
  const fetcher = useCallback(
    async (signal: AbortSignal): Promise<BookingOptions> => {
      const [locations, rideTypes] = await Promise.all([
        fetchLocations({ signal }),
        fetchRideTypes({ signal }),
      ])

      return { locations, rideTypes }
    },
    [],
  )

  return useAsync(fetcher)
}
