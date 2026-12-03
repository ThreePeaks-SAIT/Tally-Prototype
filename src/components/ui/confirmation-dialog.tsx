'use client'

import { AlertTriangle, LoaderCircle } from 'lucide-react'
import { useEffect, useRef } from 'react'

type ConfirmationDialogProps = {
  confirmLabel: string
  description: string
  isPending?: boolean
  onClose: () => void
  onConfirm: () => void
  open: boolean
  title: string
  tone?: 'default' | 'danger'
}

export function ConfirmationDialog({
  confirmLabel,
  description,
  isPending = false,
  onClose,
  onConfirm,
  open,
  title,
  tone = 'default',
}: ConfirmationDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    cancelButtonRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPending) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isPending, onClose, open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/45 px-4 py-8" role="presentation">
      <section
        aria-describedby="confirmation-description"
        aria-labelledby="confirmation-title"
        aria-modal="true"
        className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-modal"
        role="alertdialog"
      >
        <div className={`grid h-11 w-11 place-items-center rounded-full ${tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning'}`}>
          <AlertTriangle aria-hidden="true" size={21} />
        </div>
        <h2 className="mt-4 text-title font-bold text-foreground" id="confirmation-title">{title}</h2>
        <p className="mt-2 text-body-sm text-foreground-muted" id="confirmation-description">{description}</p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            className="h-10 rounded border border-border px-4 text-body-sm font-semibold text-foreground hover:bg-surface-muted disabled:opacity-50"
            disabled={isPending}
            onClick={onClose}
            ref={cancelButtonRef}
            type="button"
          >
            Cancel
          </button>
          <button
            className={`inline-flex h-10 items-center justify-center gap-2 rounded px-4 text-body-sm font-semibold ${tone === 'danger' ? 'bg-danger text-white hover:bg-danger/90' : 'bg-primary text-primary-foreground hover:bg-primary/90'} disabled:opacity-50`}
            disabled={isPending}
            onClick={onConfirm}
            type="button"
          >
            {isPending && <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />}
            {isPending ? 'Working...' : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
