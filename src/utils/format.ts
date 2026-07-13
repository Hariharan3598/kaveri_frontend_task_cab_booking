import { CURRENCY_CODE, LOCALE } from '../constants/fare'

/**
 * Display formatters. Every monetary, distance, and time value in the UI goes
 * through these, so formatting is consistent and locale/currency can be changed
 * in one place (constants/fare.ts).
 *
 * Formatter instances are created once at module scope rather than per call —
 * `Intl.NumberFormat` construction is comparatively expensive and these are
 * called for every row in a list.
 */

/*
 * Both fraction digits are pinned to 2. Allowing a minimum of 0 lets a trailing
 * zero drop, which renders ₹187.60 as "₹187.6" beside ₹112.32 — money must not
 * have a ragged number of decimals.
 */
const currencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY_CODE,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Formats an amount as currency. Non-finite or missing values render as zero. */
export const formatCurrency = (amount: number | null | undefined): string => {
  const safeAmount = Number.isFinite(amount) ? (amount as number) : 0
  return currencyFormatter.format(safeAmount)
}

/** Formats a distance in kilometres, e.g. `12.4 km`. */
export const formatDistance = (distanceKm: number | null | undefined): string => {
  const safeDistance = Number.isFinite(distanceKm) ? (distanceKm as number) : 0
  return `${safeDistance.toFixed(1)} km`
}

/** Formats a duration in minutes as `45 min` or `1 h 15 min`. */
export const formatDuration = (minutes: number | null | undefined): string => {
  const safeMinutes =
    Number.isFinite(minutes) && (minutes as number) > 0
      ? Math.round(minutes as number)
      : 0

  if (safeMinutes < 60) {
    return `${safeMinutes} min`
  }

  const hours = Math.floor(safeMinutes / 60)
  const remainingMinutes = safeMinutes % 60

  return remainingMinutes === 0
    ? `${hours} h`
    : `${hours} h ${remainingMinutes} min`
}

/**
 * Formats an ISO 8601 timestamp for display.
 *
 * Returns an em dash for missing or unparseable values rather than throwing or
 * rendering `Invalid Date`, so a corrupt record degrades gracefully.
 */
export const formatDateTime = (isoTimestamp: string | null | undefined): string => {
  if (!isoTimestamp) {
    return '—'
  }

  const timestamp = Date.parse(isoTimestamp)
  if (Number.isNaN(timestamp)) {
    return '—'
  }

  return dateTimeFormatter.format(new Date(timestamp))
}

/** Formats a driver rating, e.g. `4.8`. */
export const formatRating = (rating: number | null | undefined): string => {
  const safeRating = Number.isFinite(rating) ? (rating as number) : 0
  return safeRating.toFixed(1)
}
