import { Link } from 'react-router-dom'
import { Spinner } from '../components/common/Spinner'
import { StateMessage } from '../components/common/StateMessage'
import { TripCard } from '../components/trips/TripCard'
import { ROUTES } from '../constants/app'
import { RequestStatus } from '../context/tripReducer'
import { useTrips } from '../hooks/useTrips'

/**
 * Every trip the rider has taken, newest first.
 *
 * Reads from the shared store rather than fetching its own copy, so a trip
 * booked or cancelled on the booking screen is already reflected here — no
 * refetch, and no chance of the two screens disagreeing.
 */
export const TripHistoryPage = () => {
  const { state, loadTrips } = useTrips()

  const isLoading = state.listStatus === RequestStatus.Loading
  const hasFailed = state.listStatus === RequestStatus.Error
  const isEmpty = state.listStatus === RequestStatus.Success && state.trips.length === 0

  return (
    <div className="page">
      <h1 className="page__title">Trip history</h1>

      {isLoading ? (
        <div className="page__loading">
          <Spinner label="Loading your trips" />
        </div>
      ) : null}

      {hasFailed ? (
        <StateMessage
          isError
          title="We could not load your trips"
          description={state.listError ?? undefined}
          onRetry={() => {
            void loadTrips()
          }}
        />
      ) : null}

      {isEmpty ? (
        <StateMessage
          title="No trips yet"
          description="Once you book a ride, it will show up here."
        >
          <Link className="button button--primary" to={ROUTES.book}>
            <span>Book your first ride</span>
          </Link>
        </StateMessage>
      ) : null}

      {state.trips.length > 0 ? (
        <ul className="trip-list">
          {state.trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} />
          ))}
        </ul>
      ) : null}
    </div>
  )
}
