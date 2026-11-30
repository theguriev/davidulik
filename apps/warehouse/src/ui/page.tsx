import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/// The content column of a page: one gutter, one measure — the title never
/// moves between sections. 16 px on a phone, 32 px from `sm` up.
export const Page = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div
    className={cn(
      'mx-auto flex w-full max-w-[960px] flex-col gap-6 px-4 pt-6 pb-8 sm:px-8',
      className,
    )}
  >
    {children}
  </div>
)

/// The head of a page:
///
///   eyebrow   a way back («← Видача товару»), quiet, above
///   title     28 bold, sentence case
///   meta      a state, as a chip next to the title
export const PageHeader = ({
  title,
  meta,
  eyebrow,
}: {
  title: ReactNode
  meta?: ReactNode
  eyebrow?: ReactNode
}) => (
  <header className="flex flex-col gap-1">
    {eyebrow}
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <h1 className="text-title font-bold tracking-[-0.015em] text-balance text-text tabular">
        {title}
      </h1>
      {meta}
    </div>
  </header>
)

/// An empty or nothing-here state: a quiet glyph, a title, one sentence, and
/// at most one way forward.
export const EmptyState = ({
  icon,
  title,
  message,
  action,
  className,
}: {
  icon: ReactNode
  title: string
  message?: ReactNode
  action?: ReactNode
  className?: string
}) => (
  <div className={cn('flex flex-col items-center px-6 py-14 text-center', className)}>
    <div
      aria-hidden="true"
      className="mb-4 flex size-12 items-center justify-center rounded-[14px] text-text-2 tint-hover [&_svg]:size-6 [&_svg]:stroke-[1.75]"
    >
      {icon}
    </div>
    <h2 className="text-heading font-bold text-balance text-text">{title}</h2>
    {message ? (
      <p className="mt-1.5 max-w-[440px] text-callout text-pretty text-text-2">{message}</p>
    ) : null}
    {action ? <div className="mt-6">{action}</div> : null}
  </div>
)

/// A flat card: surface, no outline.
export const Card = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('rounded-[16px] bg-surface', className)}>{children}</div>
)
