interface SpinnerProps {
  /** Announced to screen readers while the spinner is visible. */
  readonly label?: string
  readonly size?: 'small' | 'medium'
}

/**
 * Indeterminate loading indicator.
 *
 * `role="status"` with `aria-live="polite"` means a screen reader announces the
 * label when loading begins, rather than the user hearing nothing at all.
 */
export const Spinner = ({ label = 'Loading', size = 'medium' }: SpinnerProps) => (
  <span className={`spinner spinner--${size}`} role="status" aria-live="polite">
    <span className="spinner__circle" aria-hidden="true" />
    <span className="visually-hidden">{label}</span>
  </span>
)
