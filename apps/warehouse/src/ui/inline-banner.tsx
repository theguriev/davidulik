import { CircleAlert, CircleCheck, Inbox, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/// One style for every message on a card or a form. Errors (and only errors)
/// are announced as alerts; error and warning are tinted, the rest sit on a
/// neutral wash. Not a toast, not red text under a button.

export type BannerKind = 'error' | 'empty' | 'info' | 'done' | 'warning'

const icons: Record<BannerKind, typeof Info> = {
  error: CircleAlert,
  empty: Inbox,
  info: Info,
  done: CircleCheck,
  warning: TriangleAlert,
}

const tint: Record<BannerKind, string> = {
  error: 'text-danger',
  empty: 'text-muted',
  info: 'text-muted',
  done: 'text-success',
  warning: 'text-warning',
}

const wash: Record<BannerKind, string> = {
  error: 'bg-[color-mix(in_srgb,var(--danger)_12%,transparent)]',
  // «Nothing here yet» is not news: a quiet line, no box.
  empty: 'bg-transparent',
  info: 'bg-[color-mix(in_srgb,var(--text)_5%,transparent)]',
  done: 'bg-[color-mix(in_srgb,var(--success)_12%,transparent)]',
  warning: 'bg-[color-mix(in_srgb,var(--warning)_12%,transparent)]',
}

export type InlineBannerProps = {
  kind: BannerKind
  message: ReactNode
  action?: { label: string; onClick: () => void } | undefined
  className?: string
}

export const InlineBanner = ({ kind, message, action, className }: InlineBannerProps) => {
  const Icon = icons[kind]
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn('flex items-center gap-3 rounded-[14px] px-3.5 py-3', wash[kind], className)}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <Icon
          aria-hidden="true"
          className={cn('mt-0.5 size-[17px] shrink-0', tint[kind])}
          strokeWidth={2.25}
        />
        <p className="min-w-0 text-caption text-text-2">{message}</p>
      </div>
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          className="min-h-9 shrink-0 rounded-full px-3.5 text-caption font-bold text-text tint-active"
        >
          {action.label}
        </button>
      ) : null}
    </div>
  )
}
