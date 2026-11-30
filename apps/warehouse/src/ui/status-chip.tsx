import { Check } from 'lucide-react'
import type { InvoiceStatus } from '@/api/types'
import { t } from '@/i18n'
import { cn } from '@/lib/cn'

/// The invoice's state next to its title. Colour is never the only signal:
/// «done» carries a check, «active» a dot, and both carry the word.
export const StatusChip = ({ status }: { status: InvoiceStatus }) => (
  <span
    className={cn(
      'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-caption font-semibold whitespace-nowrap text-text',
      status === 'done' && 'bg-[color-mix(in_srgb,var(--success)_18%,transparent)]',
      status === 'active' && 'bg-[color-mix(in_srgb,var(--warning)_16%,transparent)]',
      status === 'waiting' && 'tint-active',
    )}
  >
    {status === 'done' ? <Check aria-hidden="true" className="size-3.5" strokeWidth={3} /> : null}
    {status === 'active' ? (
      <span aria-hidden="true" className="size-2 rounded-full bg-warning" />
    ) : null}
    {status === 'done'
      ? t.invoice.statusDone
      : status === 'active'
        ? t.invoice.statusActive
        : t.invoice.statusWaiting}
  </span>
)
