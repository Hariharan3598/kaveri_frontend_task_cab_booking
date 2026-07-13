import { useId, useMemo } from 'react'
import type { RideType, RideTypeId } from '../../types/booking'
import { calculateFare } from '../../utils/fare'
import { formatCurrency, formatDuration } from '../../utils/format'

interface RideTypeSelectorProps {
  readonly rideTypes: readonly RideType[]
  readonly selectedRideTypeId: RideTypeId | ''
  /** Distance of the chosen route. `0` until both locations are picked. */
  readonly distanceKm: number
  readonly disabled?: boolean
  readonly error?: string
  readonly onChange: (rideTypeId: RideTypeId) => void
}

/**
 * Choice of vehicle, showing each option's fare for the selected route.
 *
 * Built as a real radio group (`fieldset` + `legend` + `input[type=radio]`)
 * rather than clickable divs, so it is keyboard-navigable with arrow keys and
 * announced as a group by screen readers — behaviour that would otherwise have
 * to be rebuilt by hand.
 *
 * Fares are computed with the shared `calculateFare`, the same function the trip
 * itself is priced with, so the figure shown here is the figure charged.
 */
export const RideTypeSelector = ({
  rideTypes,
  selectedRideTypeId,
  distanceKm,
  disabled = false,
  error,
  onChange,
}: RideTypeSelectorProps) => {
  const groupId = useId()
  const errorId = `${groupId}-error`

  /**
   * Recomputed only when the route or the ride types change — not on every
   * keystroke elsewhere in the form.
   */
  const pricedRideTypes = useMemo(
    () =>
      rideTypes.map((rideType) => ({
        rideType,
        fare: calculateFare(distanceKm, rideType),
      })),
    [rideTypes, distanceKm],
  )

  const hasRoute = distanceKm > 0

  return (
    <fieldset
      className="ride-types"
      aria-invalid={Boolean(error)}
      aria-describedby={error ? errorId : undefined}
      disabled={disabled}
    >
      <legend className="field__label">Choose a ride</legend>

      <div className="ride-types__list">
        {pricedRideTypes.map(({ rideType, fare }) => {
          const inputId = `${groupId}-${rideType.id}`
          const isSelected = selectedRideTypeId === rideType.id

          return (
            <label
              key={rideType.id}
              className={`ride-type ${isSelected ? 'ride-type--selected' : ''}`}
              htmlFor={inputId}
            >
              <input
                id={inputId}
                type="radio"
                name={groupId}
                className="ride-type__input"
                value={rideType.id}
                checked={isSelected}
                onChange={() => {
                  onChange(rideType.id)
                }}
              />

              <span className="ride-type__body">
                <span className="ride-type__header">
                  <span className="ride-type__label">{rideType.label}</span>
                  {/* Falls back to an em dash until a route is chosen, rather than
                      showing a misleading zero fare. */}
                  <span className="ride-type__fare">
                    {hasRoute ? formatCurrency(fare.total) : '—'}
                  </span>
                </span>

                <span className="ride-type__description">{rideType.description}</span>

                <span className="ride-type__meta">
                  <span>{rideType.capacity} seats</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDuration(rideType.etaMinutes)} away</span>
                  {rideType.surgeMultiplier > 1 ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="ride-type__surge">
                        {rideType.surgeMultiplier}x surge
                      </span>
                    </>
                  ) : null}
                </span>
              </span>
            </label>
          )
        })}
      </div>

      {error ? (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
