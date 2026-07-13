import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Spinner } from './Spinner'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant
  /** Shows a spinner and blocks interaction while an action is in flight. */
  readonly isLoading?: boolean
  readonly children: ReactNode
}

/**
 * The app's only button.
 *
 * Defaults `type` to `"button"`: an HTML button inside a form defaults to
 * `"submit"`, so a cancel or secondary action placed in a form would silently
 * submit it. Making the safe value the default prevents that class of bug at
 * every call site.
 *
 * While `isLoading`, the button is disabled and marked `aria-busy`, so a double
 * click cannot fire the action twice.
 */
export const Button = ({
  variant = 'primary',
  isLoading = false,
  disabled = false,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) => (
  <button
    type={type}
    className={['button', `button--${variant}`, className].filter(Boolean).join(' ')}
    disabled={disabled || isLoading}
    aria-busy={isLoading}
    {...rest}
  >
    {isLoading ? <Spinner size="small" label="Working" /> : null}
    <span>{children}</span>
  </button>
)
