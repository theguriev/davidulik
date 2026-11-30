import { t } from '@/i18n'
import { cn } from '@/lib/cn'

/// The app's name with the accent dot — the only brand mark there is.
export const Brand = ({ className }: { className?: string }) => (
  <span
    className={cn(
      'inline-flex items-center gap-2.5 text-body font-bold tracking-[-0.01em] text-text',
      className,
    )}
  >
    <span aria-hidden="true" className="size-2.5 rounded-full bg-accent" />
    {t.app.name}
  </span>
)
