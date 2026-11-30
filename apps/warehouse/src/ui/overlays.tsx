import { AlertDialog, Dialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Button } from './button'

/// A modal card in the middle of the screen — «Вікно вибору». Wells and
/// secondary buttons inside it sit on surface2. Closes on Escape and on a tap
/// outside; the title is the accessible name.
export const Modal = ({
  open,
  onOpenChange,
  title,
  description,
  wide = false,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string | undefined
  /// For a form with rows of fields («Додати постачання»).
  wide?: boolean
  children: ReactNode
}) => (
  <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim data-[state=open]:animate-[fade-in_150ms_ease-out]" />
      <Dialog.Content
        className={cn(
          'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] -translate-x-1/2',
          wide ? 'max-w-[640px]' : 'max-w-[440px]',
          ' -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-[20px] bg-surface p-6 shadow-e3 outline-none data-[state=open]:animate-[fade-in_150ms_ease-out]',
        )}
      >
        <div className="flex flex-col gap-1">
          <Dialog.Title className="text-heading font-bold text-text">{title}</Dialog.Title>
          {description ? (
            <Dialog.Description className="text-callout text-text-2">
              {description}
            </Dialog.Description>
          ) : (
            <Dialog.Description className="sr-only">{title}</Dialog.Description>
          )}
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
)

/// «Are you sure?» for something that undoes work. The way out is the default
/// focus; the destructive button says what it does, not «OK».
export const ConfirmDialog = ({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  busy = false,
  error,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  busy?: boolean
  error?: ReactNode
}) => (
  <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="fixed inset-0 z-40 bg-scrim data-[state=open]:animate-[fade-in_150ms_ease-out]" />
      <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100vw-32px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-surface p-6 shadow-e3 outline-none">
        <AlertDialog.Title className="text-heading font-bold text-balance text-text">
          {title}
        </AlertDialog.Title>
        <AlertDialog.Description className="mt-2 text-callout text-pretty text-text-2">
          {message}
        </AlertDialog.Description>
        {error ? <div className="mt-4">{error}</div> : null}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <AlertDialog.Cancel asChild>
            <Button variant="quiet">{cancelLabel}</Button>
          </AlertDialog.Cancel>
          <Button variant="dangerFill" busy={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>
)
