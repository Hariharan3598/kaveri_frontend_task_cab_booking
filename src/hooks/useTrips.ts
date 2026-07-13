import { useContext } from 'react'
import { TripContext } from '../context/tripContext'
import type { TripContextValue } from '../context/tripContext'

/**
 * Accesses the shared trip store.
 *
 * Throws when used outside `TripProvider` rather than returning empty state, so
 * a misplaced component fails loudly at development time instead of silently
 * rendering an empty trip list that looks like a data bug.
 */
export const useTrips = (): TripContextValue => {
  const context = useContext(TripContext)

  if (!context) {
    throw new Error('useTrips must be used within a TripProvider.')
  }

  return context
}
