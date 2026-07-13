import { RequestStatus } from '../../context/tripReducer'
import { useTrips } from '../../hooks/useTrips'
import type { Trip } from '../../types/booking'
import { TripStatus } from '../../types/booking'
import { isTripTerminal, TRIP_STATUS_LABEL, TRIP_STATUS_TONE } from '../../utils/trip'
import { Badge } from '../common/Badge'
import { Button } from '../common/Button'
import { Spinner } from '../common/Spinner'
import { TripActions } from '../trips/TripActions'
import { DriverCard } from './DriverCard'
import { FareBreakdownPanel } from './FareBreakdownPanel'

interface ActiveTripPanelProps {
  readonly trip: Trip
  readonly onBookAnother: () => void
}

/**
 * The trip the rider has just booked, through every stage of its life: the
 * driver search, the assigned driver, the trip under way, and how it ended.
 *
 * Each stage is driven by the trip's status rather than by local component
 * state, so a reload mid-trip restores exactly the right view instead of
 * dropping the rider back on an empty booking form.
 */
export const ActiveTripPanel = ({ trip, onBookAnother }: ActiveTripPanelProps) => {
  const { state } = useTrips()

  const isAllocating =
    state.bookingStatus === RequestStatus.Loading && state.activeTripId === trip.id

  const isFinished = isTripTerminal(trip)

  return (
    <section className="active-trip" aria-label="Your ride">
      <header className="active-trip__header">
        <div>
          <p className="active-trip__route">
            <span>{trip?.pickup?.name ?? '—'}</span>
            <span className="active-trip__arrow" aria-hidden="true">
              →
            </span>
            <span>{trip?.drop?.name ?? '—'}</span>
          </p>
          <p className="active-trip__ride-type">{trip?.rideTypeLabel ?? ''}</p>
        </div>

        <Badge tone={TRIP_STATUS_TONE[trip.status]}>
          {TRIP_STATUS_LABEL[trip.status]}
        </Badge>
      </header>

      {isAllocating ? (
        <div className="active-trip__searching">
          <Spinner label="Finding a driver near you" />
          <p>Finding a driver near you…</p>
        </div>
      ) : null}

      {/* The booking error is rendered here rather than inside TripActions so it
          sits with the trip it refers to. Retrying is offered by TripActions
          whenever the trip is still searching. */}
      {state.bookingError && state.activeTripId === trip.id ? (
        <p className="active-trip__error" role="alert">
          {state.bookingError}
        </p>
      ) : null}

      {trip.status === TripStatus.NoDriverFound ? (
        <p className="active-trip__note">
          We could not find a driver for this ride. Please try booking again.
        </p>
      ) : null}

      {trip.driver ? <DriverCard driver={trip.driver} /> : null}

      <FareBreakdownPanel
        fare={trip.fare}
        title={trip.status === TripStatus.Completed ? 'Fare charged' : 'Fare'}
      />

      {trip.cancellationFee > 0 ? (
        <p className="active-trip__note">
          This ride was cancelled after a driver was assigned, so a cancellation
          fee applied.
        </p>
      ) : null}

      <TripActions trip={trip} />

      {isFinished ? (
        <Button variant="secondary" onClick={onBookAnother}>
          Book another ride
        </Button>
      ) : null}
    </section>
  )
}
