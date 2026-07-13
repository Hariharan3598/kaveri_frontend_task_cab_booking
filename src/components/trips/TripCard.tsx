import type { Trip } from '../../types/booking'
import {
  formatCurrency,
  formatDateTime,
  formatDistance,
  formatDuration,
} from '../../utils/format'
import { TRIP_STATUS_LABEL, TRIP_STATUS_TONE } from '../../utils/trip'
import { Badge } from '../common/Badge'
import { TripActions } from './TripActions'

interface TripCardProps {
  readonly trip: Trip
}

/**
 * One trip in the history list.
 *
 * The fare shown is the one stored on the trip, not a recalculation — a trip
 * booked under an old rate card must keep showing what the rider actually paid.
 *
 * Renders `TripActions`, so an unfinished trip can still be cancelled, started,
 * or completed from history. That matters after a reload, when the booking
 * screen no longer has an active trip but the trip itself is still running.
 */
export const TripCard = ({ trip }: TripCardProps) => (
  <li className="trip-card">
    <header className="trip-card__header">
      <div>
        <p className="trip-card__route">
          <span>{trip?.pickup?.name ?? '—'}</span>
          <span className="trip-card__arrow" aria-hidden="true">
            →
          </span>
          <span>{trip?.drop?.name ?? '—'}</span>
        </p>
        <p className="trip-card__timestamp">
          <time dateTime={trip?.createdAt ?? undefined}>
            {formatDateTime(trip?.createdAt)}
          </time>
        </p>
      </div>

      <Badge tone={TRIP_STATUS_TONE[trip.status]}>
        {TRIP_STATUS_LABEL[trip.status]}
      </Badge>
    </header>

    <dl className="trip-card__details">
      <div className="trip-card__detail">
        <dt>Ride</dt>
        <dd>{trip?.rideTypeLabel ?? '—'}</dd>
      </div>

      <div className="trip-card__detail">
        <dt>Distance</dt>
        <dd>{formatDistance(trip?.fare?.distanceKm)}</dd>
      </div>

      <div className="trip-card__detail">
        <dt>Duration</dt>
        <dd>{formatDuration(trip?.fare?.durationMinutes)}</dd>
      </div>

      <div className="trip-card__detail">
        <dt>Driver</dt>
        <dd>{trip?.driver?.name ?? 'Not assigned'}</dd>
      </div>

      <div className="trip-card__detail trip-card__detail--fare">
        <dt>Fare</dt>
        <dd>{formatCurrency(trip?.fare?.total)}</dd>
      </div>
    </dl>

    {trip.cancellationFee > 0 ? (
      <p className="trip-card__note">
        Cancellation fee: {formatCurrency(trip.cancellationFee)}
      </p>
    ) : null}

    <TripActions trip={trip} />
  </li>
)
