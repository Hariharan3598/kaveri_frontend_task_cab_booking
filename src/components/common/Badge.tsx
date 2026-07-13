import type { ReactNode } from 'react'

type BadgeTone = 'info' | 'success' | 'danger' | 'neutral'

interface BadgeProps {
  readonly tone?: BadgeTone
  readonly children: ReactNode
}

/**
 * Status pill.
 *
 * The tone only drives colour. The status text is always rendered, so the state
 * is never communicated by colour alone — which would make it invisible to a
 * colour-blind user.
 */
export const Badge = ({ tone = 'neutral', children }: BadgeProps) => (
  <span className={`badge badge--${tone}`}>{children}</span>
)
