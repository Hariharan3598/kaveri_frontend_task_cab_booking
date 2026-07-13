import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Button } from './Button'

interface ConfirmDialogProps {
  readonly isOpen: boolean
  readonly title: string
  readonly confirmLabel: string
  readonly cancelLabel?: string
  readonly isConfirming?: boolean
  /** Styles the confirm button as destructive. */
  readonly isDestructive?: boolean
  readonly onConfirm: () => void
  readonly onClose: () => void
  readonly children?: ReactNode
}

/**
 * Modal confirmation, built on the native `<dialog>` element.
 *
 * `showModal()` provides focus trapping, Escape-to-close, initial focus, and an
 * inert background for free — all of which a hand-rolled div-based modal has to
 * reimplement, and usually gets wrong.
 *
 * The dialog is closed imperatively rather than unmounted so the browser can run
 * its own close behaviour, including restoring focus to the element that opened
 * it.
 */
export const ConfirmDialog = ({
  isOpen,
  title,
  confirmLabel,
  cancelLabel = 'Go back',
  isConfirming = false,
  isDestructive = false,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }

    if (isOpen && !dialog.open) {
      dialog.showModal()
    } else if (!isOpen && dialog.open) {
      dialog.close()
    }
  }, [isOpen])

  /**
   * Fires for every close, including Escape and the browser's own dismissal —
   * so parent state stays in sync with the dialog no matter how it was closed.
   */
  const handleClose = (): void => {
    if (isOpen) {
      onClose()
    }
  }

  return (
    <dialog ref={dialogRef} className="dialog" onClose={handleClose}>
      <h2 className="dialog__title">{title}</h2>
      <div className="dialog__body">{children}</div>
      <div className="dialog__actions">
        <Button variant="ghost" onClick={onClose} disabled={isConfirming}>
          {cancelLabel}
        </Button>
        <Button
          variant={isDestructive ? 'danger' : 'primary'}
          onClick={onConfirm}
          isLoading={isConfirming}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  )
}
