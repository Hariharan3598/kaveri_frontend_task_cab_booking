import { BookingForm } from '../components/booking/BookingForm'
import { ActiveTripPanel } from '../components/booking/ActiveTripPanel'
import { Spinner } from '../components/common/Spinner'
import { StateMessage } from '../components/common/StateMessage'
import { RequestStatus } from '../context/tripReducer'
import { useBookingOptions } from '../hooks/useBookingOptions'
import { useTrips } from '../hooks/useTrips'
import type { BookingRequest } from '../types/booking'

/**
 * Book a ride.
 *
 * Shows the booking form until a trip exists, then swaps to the active-trip
 * panel and stays there through the driver search, the assigned driver, and the
 * end of the trip. The switch is driven by whether a trip is active, not by a
 * local "step" variable, so the two can never disagree.
 */
export const BookRidePage = () => {
  const { state, activeTrip, bookRide, resetBooking } = useTrips()
  const { data: options, status, error, isLoading, refetch } = useBookingOptions()

  const isSubmitting = state.bookingStatus === RequestStatus.Loading && !activeTrip

  const handleSubmit = (request: BookingRequest): void => {
    void bookRide(request)
  }

  if (activeTrip) {
    return (
      <div className="page">
        <h1 className="page__title">Your ride</h1>
        <ActiveTripPanel trip={activeTrip} onBookAnother={resetBooking} />
      </div>
    )
  }

  return (
    <div className="page">
      <h1 className="page__title">Book a ride</h1>

      {isLoading ? (
        <div className="page__loading">
          <Spinner label="Loading booking options" />
        </div>
      ) : null}

      {status === RequestStatus.Error ? (
        <StateMessage
          isError
          title="We could not load booking options"
          description={error ?? undefined}
          onRetry={refetch}
        />
      ) : null}

      {/* The booking itself can fail before a trip is ever created — an invalid
          request, or the network dropping. That error belongs here, because there
          is no trip panel to show it in. */}
      {state.bookingError && !state.activeTripId ? (
        <p className="page__error" role="alert">
          {state.bookingError}
        </p>
      ) : null}

      {options ? (
        <BookingForm
          options={options}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
        />
      ) : null}
    </div>
  )
}
