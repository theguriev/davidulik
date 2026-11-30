import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Spinner } from '@/ui/spinner'

/// A big option of «Вікно вибору»: an icon and a label, 64 px tall. The
/// `primary` one is the accent — at most one per window.
export const ChoiceButton = ({
  primary = false,
  busy = false,
  icon,
  onClick,
  children,
}: {
  primary?: boolean
  busy?: boolean
  icon: ReactNode
  onClick: () => void
  children: ReactNode
}) => (
  <button
    type="button"
    aria-busy={busy || undefined}
    onClick={busy ? undefined : onClick}
    className={cn(
      'flex h-16 items-center gap-3.5 rounded-[14px] px-5 text-left text-body font-semibold transition-[filter] hover:brightness-[0.97] active:brightness-95',
      '[&_svg]:size-6 [&_svg]:stroke-[1.75]',
      primary
        ? 'bg-accent text-ink'
        : 'bg-surface-2 text-text shadow-[inset_0_0_0_1px_var(--surface-3)]',
    )}
  >
    <span aria-hidden="true">{busy ? <Spinner className="size-6" /> : icon}</span>
    {children}
  </button>
)
