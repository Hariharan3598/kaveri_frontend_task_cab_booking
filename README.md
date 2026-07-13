# Kaveri Cabs — Cab Booking Application

A cab booking app built with React 19, TypeScript, and Vite. It runs entirely against
mock JSON data — no backend required.

## Features

| Feature | What it does |
| --- | --- |
| **Book a ride** | Choose pickup and drop, pick a ride type, see the fare before confirming |
| **Driver allocation** (mock) | Finds the *nearest available* driver for the chosen ride type |
| **Fare calculation** | Itemised: base + distance + time, with surge and a minimum-fare floor |
| **Trip history** | Every trip, newest first, persisted across reloads |
| **Ride cancellation** | Free while searching; a flat fee once a driver is on the way |

Trips also run through their full lifecycle — `Start trip` and `Complete trip` are
available once a driver is assigned.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
```

```bash
npm run build    # type-check + production build
npm run lint     # ESLint
```

## Architecture

The guiding constraint: **swapping the mock data for a real API should only touch
`services/`**. Nothing above that layer knows the backend is fake.

```
src/
  mocks/
    data/*.json     Seed data: locations, ride types, drivers, trips
    db.ts           Mock "server": owns trips, persists them to localStorage
  services/
    mockApi.ts      Simulates latency + failures. The ONLY module that knows the
                    backend is mocked — replace it with fetch() and the rest of
                    the app is unchanged.
    tripService.ts  Trip lifecycle. Validates every state transition.
    driverService.ts, locationService.ts, storage.ts
  utils/            Pure functions: fare, distance, validation, lifecycle rules
  context/          One trip store (reducer). Booking and history read the same state.
  hooks/            useTrips (the store), useAsync (loading / error / data)
  components/       common/ (Button, Badge, Dialog…), booking/, trips/
  pages/            BookRidePage, TripHistoryPage
  types/            Domain types and the API error type
  constants/        Fare policy, mock config, routes
```

## Key design decisions

**Fare is calculated once, by one function.**
`calculateFare()` is pure, and it is the only thing that prices a ride. The figure on the
ride-type card, the figure in the estimate panel, and the figure stored on the trip are
the same object — they cannot drift apart. Historic trips display the fare that was
*stored*, not a recalculation, so a trip booked under an old rate card still shows what
the rider actually paid.

**Per-ride-type rates live in data, not code.**
`baseFare`, `perKmRate`, `perMinuteRate`, and `surgeMultiplier` are fields on each ride
type in `rideTypes.json`. Changing prices never means touching the fare calculator.

**The cancellation fee has exactly one definition.**
`getCancellationFee()` in `utils/trip.ts` — free while still searching for a driver, a
flat fee once one has been assigned and is en route. The confirmation dialog and the
stored trip record both read it, so the amount quoted is provably the amount charged.

**A failed driver search and a failed network call are different things.**

- *No driver available* is a real answer — the trip ends as `NO_DRIVER_FOUND`.
- *A transport error* is not an answer — the trip stays `SEARCHING_DRIVER` and the rider
  is offered a retry.

A dropped connection is therefore never reported to the rider as "no cabs available", and
because a searching trip is always cancellable, they are never stuck.

**Cancelling during the driver search wins.**
The search takes ~2.5 seconds, so a rider can cancel while allocation is still in flight.
`assignDriverToTrip()` refuses to attach a driver to a trip that is no longer searching,
so the cancellation stands.

**The service layer is the authority, not the UI.**
Every state transition is validated in `tripService` before it is applied. The UI only
*reflects* the rules (through `canCancelTrip`, `canStartTrip`, …) — it does not enforce
them. A stale button or a double click therefore cannot drive a trip into an invalid state.

**Trip state is not duplicated.**
Booking and history both read from one `TripProvider`. A ride cancelled on the booking
screen is already correct in history — no refetch, and no chance of the two disagreeing.

## Seed data

`trips.json` stores *references* (`pickupId`, `rideTypeId`) and **relative** timestamps
(`createdAtMinutesAgo`), not fully-formed trips. `db.ts` builds them at load time through
the same `calculateFare()` a live booking uses. So seeded history can never disagree with
the app's own pricing, and the sample data never goes stale.

## Simulated network conditions

`src/constants/app.ts` controls the mock backend:

| Constant | Default | Effect |
| --- | --- | --- |
| `MOCK_FAILURE_RATE` | `0` | Chance any API call fails. **Raise to ~0.3 to see the error and retry states.** |
| `NO_DRIVER_FOUND_RATE` | `0.1` | Chance a driver search legitimately finds nobody |
| `DRIVER_SEARCH_DURATION_MS` | `2500` | How long the search runs |

Loading, error, empty, and retry states are all implemented and reachable — the failure
rate simply defaults to `0` so the app behaves predictably out of the box.

## TypeScript notes

`strict`, `noUncheckedIndexedAccess`, and `resolveJsonModule` are enabled.

The project uses `erasableSyntaxOnly`, which forbids TypeScript `enum`, so `TripStatus`
and `RideTypeId` use the `as const` object + derived union pattern — the same
exhaustiveness checking and autocomplete, with no runtime cost.

JSON is *validated* at the boundary in `db.ts` rather than cast with `as`: a malformed row
is dropped instead of taking down the whole history. There are no type assertions and no
`any` in the codebase.

## Accessibility

- Ride types are a real `fieldset` / radio group — arrow-key navigable and announced as a group.
- The cancel confirmation uses the native `<dialog>` element, which gives focus trapping,
  Escape-to-close, and focus restoration.
- Form errors are wired with `aria-invalid` and `aria-describedby`. Errors use
  `role="alert"`; loading states use `role="status"`.
- Status is never conveyed by colour alone — every badge carries its text.
- Light and dark themes, and `prefers-reduced-motion`, are respected.

## With more time

- **Unit tests.** The fare calculator, the distance helper, the cancellation rules, and the
  reducer are all pure functions with no React or storage coupling — written that way
  specifically so they can be tested in isolation. They would be the first things I'd cover.
- **Real routing distances.** Fares currently use straight-line (haversine) distance; a
  routing API would give road distance and traffic-aware duration.
- **Live driver tracking** on a map, with the driver's position updating during the trip.
- **Pagination** on trip history, which currently renders every trip.
