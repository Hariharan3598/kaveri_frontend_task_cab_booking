import type { Driver } from '../../types/booking'
import { formatRating } from '../../utils/format'

interface DriverCardProps {
  readonly driver: Driver
}

/**
 * The allocated driver and their vehicle.
 *
 * Every field is read with optional chaining and falls back to a placeholder: a
 * driver record arriving without a vehicle should degrade to an incomplete card,
 * not crash the booking screen at the moment the rider most needs it.
 */
export const DriverCard = ({ driver }: DriverCardProps) => (
  <section className="driver" aria-label="Your driver">
    <div className="driver__identity">
      <p className="driver__name">{driver?.name ?? 'Driver'}</p>
      <p className="driver__rating">
        <span aria-hidden="true">★</span>
        <span>{formatRating(driver?.rating)}</span>
        <span className="visually-hidden">out of 5</span>
      </p>
    </div>

    <dl className="driver__details">
      <div className="driver__detail">
        <dt>Vehicle</dt>
        <dd>
          {driver?.vehicle?.color ?? ''} {driver?.vehicle?.model ?? 'Not available'}
        </dd>
      </div>

      <div className="driver__detail">
        <dt>Number plate</dt>
        <dd className="driver__plate">{driver?.vehicle?.plateNumber ?? '—'}</dd>
      </div>

      <div className="driver__detail">
        <dt>Phone</dt>
        <dd>
          {driver?.phone ? (
            <a href={`tel:${driver.phone.replace(/\s/g, '')}`}>{driver.phone}</a>
          ) : (
            '—'
          )}
        </dd>
      </div>
    </dl>
  </section>
)
