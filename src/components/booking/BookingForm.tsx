import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { BookingOptions } from '../../hooks/useBookingOptions'
import type {
  BookingRequest,
  RideLocation,
  RideType,
  RideTypeId,
} from '../../types/booking'
import { getDistanceKm } from '../../utils/distance'
import { calculateFare } from '../../utils/fare'
import type { BookingFormErrors } from '../../utils/validation'
import {
  emptyBookingFormValues,
  isBookingFormValid,
  validateBookingForm,
} from '../../utils/validation'
import { Button } from '../common/Button'
import { SelectField } from '../common/SelectField'
import type { SelectOption } from '../common/SelectField'
import { FareBreakdownPanel } from './FareBreakdownPanel'
import { RideTypeSelector } from './RideTypeSelector'

interface BookingFormProps {
  readonly options: BookingOptions
  readonly isSubmitting: boolean
  readonly onSubmit: (request: BookingRequest) => void
}

/*
 * Shared empty fallbacks, defined once at module scope.
 *
 * Writing `options?.locations ?? []` inline would allocate a new array on every
 * render, which changes the identity of every dependency array below and defeats
 * the memoisation entirely.
 */
const NO_LOCATIONS: readonly RideLocation[] = []
const NO_RIDE_TYPES: readonly RideType[] = []

/**
 * Pickup, drop, and ride type, with a live fare estimate.
 *
 * Errors are shown only after the first submit attempt (`hasSubmitted`), so the
 * rider is not told the form is invalid before they have had a chance to fill
 * it in — but once they have tried, errors update live as they correct them.
 */
export const BookingForm = ({ options, isSubmitting, onSubmit }: BookingFormProps) => {
  const [values, setValues] = useState(emptyBookingFormValues)
  const [hasSubmitted, setHasSubmitted] = useState(false)

  const locations = useMemo(() => options?.locations ?? NO_LOCATIONS, [options])
  const rideTypes = useMemo(() => options?.rideTypes ?? NO_RIDE_TYPES, [options])

  const locationOptions = useMemo<readonly SelectOption[]>(
    () =>
      locations.map((location) => ({
        value: location.id,
        label: location.name,
      })),
    [locations],
  )

  const pickup = useMemo(
    () => locations.find((location) => location.id === values.pickupId) ?? null,
    [locations, values.pickupId],
  )

  const drop = useMemo(
    () => locations.find((location) => location.id === values.dropId) ?? null,
    [locations, values.dropId],
  )

  const selectedRideType = useMemo(
    () => rideTypes.find((rideType) => rideType.id === values.rideTypeId) ?? null,
    [rideTypes, values.rideTypeId],
  )

  /** Zero until both ends of the route are chosen, which suppresses the fare panel. */
  const distanceKm = useMemo(
    () =>
      pickup && drop && pickup.id !== drop.id
        ? getDistanceKm(pickup.coordinates, drop.coordinates)
        : 0,
    [pickup, drop],
  )

  const estimatedFare = useMemo(
    () => calculateFare(distanceKm, selectedRideType),
    [distanceKm, selectedRideType],
  )

  const errors: BookingFormErrors = useMemo(
    () => (hasSubmitted ? validateBookingForm(values) : {}),
    [hasSubmitted, values],
  )

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setHasSubmitted(true)

    const validationErrors = validateBookingForm(values)
    if (!isBookingFormValid(validationErrors) || !values.rideTypeId) {
      return
    }

    onSubmit({
      pickupId: values.pickupId,
      dropId: values.dropId,
      rideTypeId: values.rideTypeId,
    })
  }

  const showFare = distanceKm > 0 && selectedRideType !== null

  return (
    <form className="booking-form" onSubmit={handleSubmit} noValidate>
      <div className="booking-form__route">
        <SelectField
          label="Pickup"
          value={values.pickupId}
          options={locationOptions}
          placeholder="Where from?"
          error={errors.pickupId}
          disabled={isSubmitting}
          onChange={(pickupId) => {
            setValues((previous) => ({ ...previous, pickupId }))
          }}
        />

        <SelectField
          label="Drop"
          value={values.dropId}
          options={locationOptions}
          placeholder="Where to?"
          error={errors.dropId}
          disabled={isSubmitting}
          onChange={(dropId) => {
            setValues((previous) => ({ ...previous, dropId }))
          }}
        />
      </div>

      <RideTypeSelector
        rideTypes={rideTypes}
        selectedRideTypeId={values.rideTypeId}
        distanceKm={distanceKm}
        disabled={isSubmitting}
        error={errors.rideTypeId}
        onChange={(rideTypeId: RideTypeId) => {
          setValues((previous) => ({ ...previous, rideTypeId }))
        }}
      />

      {showFare ? <FareBreakdownPanel fare={estimatedFare} /> : null}

      <Button type="submit" variant="primary" isLoading={isSubmitting}>
        {isSubmitting ? 'Booking…' : 'Book ride'}
      </Button>
    </form>
  )
}
