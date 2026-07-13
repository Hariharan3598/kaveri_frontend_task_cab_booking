import type { FareBreakdown } from '../../types/booking'
import { formatCurrency, formatDistance, formatDuration } from '../../utils/format'

interface FareBreakdownPanelProps {
  readonly fare: FareBreakdown
  readonly title?: string
}

/**
 * Itemised fare.
 *
 * Renders the breakdown that was calculated once and stored on the trip, rather
 * than recalculating from the trip's distance — so a historic trip always shows
 * the fare that was actually charged, even if the rate card has changed since.
 *
 * Marked up as a description list, which is the semantically correct element for
 * label/value pairs and reads correctly to a screen reader.
 */
export const FareBreakdownPanel = ({
  fare,
  title = 'Fare estimate',
}: FareBreakdownPanelProps) => (
  <section className="fare" aria-label={title}>
    <header className="fare__header">
      <h3 className="fare__title">{title}</h3>
      <p className="fare__route-meta">
        {formatDistance(fare.distanceKm)} · {formatDuration(fare.durationMinutes)}
      </p>
    </header>

    <dl className="fare__lines">
      <div className="fare__line">
        <dt>Base fare</dt>
        <dd>{formatCurrency(fare.baseFare)}</dd>
      </div>

      <div className="fare__line">
        <dt>Distance ({formatDistance(fare.distanceKm)})</dt>
        <dd>{formatCurrency(fare.distanceFare)}</dd>
      </div>

      <div className="fare__line">
        <dt>Time ({formatDuration(fare.durationMinutes)})</dt>
        <dd>{formatCurrency(fare.timeFare)}</dd>
      </div>

      {fare.surgeAmount > 0 ? (
        <div className="fare__line fare__line--surge">
          <dt>Surge ({fare.surgeMultiplier}x)</dt>
          <dd>{formatCurrency(fare.surgeAmount)}</dd>
        </div>
      ) : null}

      {fare.minimumFareApplied ? (
        <div className="fare__line fare__line--note">
          <dt>Minimum fare applied</dt>
          <dd aria-hidden="true">—</dd>
        </div>
      ) : null}

      <div className="fare__line fare__line--total">
        <dt>Total</dt>
        <dd>{formatCurrency(fare.total)}</dd>
      </div>
    </dl>
  </section>
)
