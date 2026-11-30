import { Check } from 'lucide-react'
import type { SupplyStatus } from '@/api/types'
import { t } from '@/i18n'
import { cn } from '@/lib/cn'

const LABEL: Record<SupplyStatus, string> = {
  expected: t.receiving.statusExpected,
  receiving: t.receiving.statusReceiving,
  accepted: t.receiving.statusAccepted,
}

/// «Очікується» (amber, hollow dot) · «Приймається» (green dot) · «Прийнята»
/// (green, check). The word is always there, so colour is never the only signal.
export const SupplyStatusChip = ({ status }: { status: SupplyStatus }) => (
  <span
    className={cn(
      'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-caption font-semibold whitespace-nowrap text-text',
      status === 'expected' && 'bg-[color-mix(in_srgb,var(--warning)_16%,transparent)]',
      status === 'receiving' && 'bg-[color-mix(in_srgb,var(--success)_12%,transparent)]',
      status === 'accepted' && 'bg-[color-mix(in_srgb,var(--success)_18%,transparent)]',
    )}
  >
    {status === 'accepted' ? (
      <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
    ) : (
      <span
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full',
          status === 'expected' ? 'shadow-[inset_0_0_0_1.5px_var(--warning)]' : 'bg-success',
        )}
      />
    )}
    {LABEL[status]}
  </span>
)
