import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import './App.css'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { Logo } from './components/common/Logo'
import { APP_NAME, ROUTES } from './constants/app'
import { TripProvider } from './context/TripProvider'
import { BookRidePage } from './pages/BookRidePage'
import { TripHistoryPage } from './pages/TripHistoryPage'

/**
 * App shell: routing, the trip store, and the top-level error boundary.
 *
 * `TripProvider` sits inside the router but outside the routes, so trip state
 * survives navigation between booking and history — a ride being allocated does
 * not lose its driver search because the rider looked at their history.
 */
const App = () => (
  <ErrorBoundary>
    <BrowserRouter>
      <TripProvider>
        <div className="app">
          <header className="app__header">
            <p className="app__brand">
              <Logo />
              <span>{APP_NAME}</span>
            </p>

            {/* NavLink sets `aria-current` automatically, so a screen reader
                announces which page is active rather than the state being
                conveyed only by the highlight colour. */}
            <nav className="app__nav" aria-label="Main">
              <NavLink to={ROUTES.book} className="app__nav-link" end>
                Book a ride
              </NavLink>
              <NavLink to={ROUTES.history} className="app__nav-link">
                Trip history
              </NavLink>
            </nav>
          </header>

          <main className="app__main">
            <Routes>
              <Route path={ROUTES.book} element={<BookRidePage />} />
              <Route path={ROUTES.history} element={<TripHistoryPage />} />
              {/* An unknown URL returns to booking rather than rendering nothing. */}
              <Route path="*" element={<Navigate to={ROUTES.book} replace />} />
            </Routes>
          </main>
        </div>
      </TripProvider>
    </BrowserRouter>
  </ErrorBoundary>
)

export default App
