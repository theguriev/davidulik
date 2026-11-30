import { cn } from '@/lib/cn'

export const Spinner = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={cn('size-5 animate-spin', className)}
  >
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
)

/// A centred spinner for a region that is loading — quiet, no visible text.
export const LoadingBlock = ({ label }: { label: string }) => (
  <div role="status" className="flex min-h-40 items-center justify-center text-muted">
    <Spinner />
    <span className="sr-only">{label}</span>
  </div>
)
