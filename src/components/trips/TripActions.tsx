import { useState } from 'react'
import { useTrips } from '../../hooks/useTrips'
import { RequestStatus } from '../../context/tripReducer'
import type { Trip } from '../../types/booking'
import { formatCurrency } from '../../utils/format'
import {
  canCancelTrip,
  canCompleteTrip,
  canRetryDriverSearch,
  canStartTrip,
  getCancellationFee,
} from '../../utils/trip'
import { Button } from '../common/Button'
import { ConfirmDialog } from '../common/ConfirmDialog'

interface TripActionsProps {
  readonly trip: Trip
}

/**
 * The actions legal for a trip in its current state.
 *
 * Which buttons appear is derived entirely from the trip's status via the shared
 * rules in `utils/trip`, so the booking screen and the history list offer exactly
 * the same controls without either reimplementing the lifecycle. A terminal trip
 * renders nothing at all.
 *
 * Reads the store directly rather than taking a dozen callbacks as props, which
 * keeps it a drop-in wherever a trip is rendered.
 */
export const TripActions = ({ trip }: TripActionsProps) => {
  const { state, cancelRide, startRide, completeRide, retryAllocation } = useTrips()
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false)

  /** True while this specific trip has an action in flight — not any trip. */
  const isPending = state.pendingTripId === trip.id

  /** True while the driver search is running for this trip. */
  const isAllocating =
    state.bookingStatus === RequestStatus.Loading && state.activeTripId === trip.id

  const cancellationFee = getCancellationFee(trip)

  // Offered whenever the trip is still searching and no search is currently
  // running — which also covers a trip left searching by a previous session.
  const showRetry = canRetryDriverSearch(trip) && !isAllocating

  const handleConfirmCancel = async (): Promise<void> => {
    await cancelRide(trip.id)
    setIsCancelDialogOpen(false)
  }

  const hasAnyAction =
    canCancelTrip(trip) || canStartTrip(trip) || canCompleteTrip(trip) || showRetry

  if (!hasAnyAction) {
    return null
  }

  return (
    <>
      <div className="trip-actions">
        {showRetry ? (
          <Button
            variant="secondary"
            onClick={() => {
              void retryAllocation(trip.id)
            }}
            disabled={isPending}
          >
            Retry driver search
          </Button>
        ) : null}

        {canStartTrip(trip) ? (
          <Button
            variant="primary"
            isLoading={isPending}
            onClick={() => {
              void startRide(trip.id)
            }}
          >
            Start trip
          </Button>
        ) : null}

        {canCompleteTrip(trip) ? (
          <Button
            variant="primary"
            isLoading={isPending}
            onClick={() => {
              void completeRide(trip.id)
            }}
          >
            Complete trip
          </Button>
        ) : null}

        {canCancelTrip(trip) ? (
          <Button
            variant="danger"
            disabled={isPending}
            onClick={() => {
              setIsCancelDialogOpen(true)
            }}
          >
            Cancel ride
          </Button>
        ) : null}
      </div>

      {state.actionError ? (
        <p className="trip-actions__error" role="alert">
          {state.actionError}
        </p>
      ) : null}

      <ConfirmDialog
        isOpen={isCancelDialogOpen}
        title="Cancel this ride?"
        confirmLabel="Yes, cancel ride"
        cancelLabel="Keep ride"
        isDestructive
        isConfirming={isPending}
        onConfirm={() => {
          void handleConfirmCancel()
        }}
        onClose={() => {
          setIsCancelDialogOpen(false)
        }}
      >
        {/* The fee quoted here comes from the same rule the service charges with,
            so the rider is never surprised by a different amount. */}
        {cancellationFee > 0 ? (
          <p>
            A driver is already on the way, so a cancellation fee of{' '}
            <strong>{formatCurrency(cancellationFee)}</strong> will be charged.
          </p>
        ) : (
          <p>No driver has been assigned yet, so cancelling is free.</p>
        )}
      </ConfirmDialog>
    </>
  )
}
