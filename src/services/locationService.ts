import { getAllLocations, getAllRideTypes } from '../mocks/db'
import type { RideLocation, RideType } from '../types/booking'
import { mockRequest } from './mockApi'
import type { MockRequestOptions } from './mockApi'

/**
 * Reference data used to populate the booking form.
 *
 * Both calls go through `mockRequest`, so the form exercises real loading and
 * error states rather than rendering instantly from a synchronous import.
 */

/** All pickup/drop points a rider can choose from. */
export const fetchLocations = (
  options?: MockRequestOptions,
): Promise<readonly RideLocation[]> =>
  mockRequest(() => getAllLocations(), options)

/** All bookable ride types, including their pricing rules. */
export const fetchRideTypes = (
  options?: MockRequestOptions,
): Promise<readonly RideType[]> => mockRequest(() => getAllRideTypes(), options)
