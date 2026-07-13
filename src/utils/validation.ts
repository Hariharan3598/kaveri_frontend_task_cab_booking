import type { RideTypeId } from '../types/booking'

/**
 * Booking form validation.
 *
 * Pure and free of React, so it can be tested directly and reused by any form
 * that books a ride.
 *
 * These rules deliberately mirror the ones `tripService.createTrip` enforces.
 * The client copy exists to give immediate, inline feedback; the service remains
 * the authority. Validating only on the client would let a stale or tampered
 * request through, and validating only on the service would mean the rider has
 * to submit before learning the form is wrong.
 */

export interface BookingFormValues {
  readonly pickupId: string
  readonly dropId: string
  readonly rideTypeId: RideTypeId | ''
}

export type BookingFormErrors = Partial<Record<keyof BookingFormValues, string>>

export const emptyBookingFormValues: BookingFormValues = {
  pickupId: '',
  dropId: '',
  rideTypeId: '',
}

export const validateBookingForm = (
  values: BookingFormValues,
): BookingFormErrors => {
  const errors: BookingFormErrors = {}

  if (!values?.pickupId) {
    errors.pickupId = 'Choose a pickup location.'
  }

  if (!values?.dropId) {
    errors.dropId = 'Choose a drop location.'
  } else if (values.dropId === values.pickupId) {
    // Reported on the drop field rather than the pickup field: the rider just
    // changed the drop, so that is where they are looking.
    errors.dropId = 'Drop location must be different from pickup.'
  }

  if (!values?.rideTypeId) {
    errors.rideTypeId = 'Choose a ride type.'
  }

  return errors
}

/** True when the form has no validation errors. */
export const isBookingFormValid = (errors: BookingFormErrors): boolean =>
  Object.keys(errors).length === 0
