import type { ReactNode } from 'react'
import { Button } from './Button'

interface StateMessageProps {
  readonly title: string
  readonly description?: string
  /** Rendered as a retry button when provided. */
  readonly onRetry?: () => void
  readonly retryLabel?: string
  /** `true` for failures, so the message is announced assertively. */
  readonly isError?: boolean
  readonly children?: ReactNode
}

/**
 * The app's empty and error state.
 *
 * Empty and error are one component because they are the same layout with
 * different copy and urgency — splitting them would duplicate the markup and
 * let the two drift apart visually.
 *
 * Errors use `role="alert"` so a screen reader announces them immediately;
 * empty states use `role="status"`, which is polite and does not interrupt.
 */
export const StateMessage = ({
  title,
  description,
  onRetry,
  retryLabel = 'Try again',
  isError = false,
  children,
}: StateMessageProps) => (
  <div
    className={`state-message ${isError ? 'state-message--error' : ''}`}
    role={isError ? 'alert' : 'status'}
  >
    <p className="state-message__title">{title}</p>
    {description ? <p className="state-message__description">{description}</p> : null}
    {children}
    {onRetry ? (
      <Button variant="secondary" onClick={onRetry}>
        {retryLabel}
      </Button>
    ) : null}
  </div>
)
