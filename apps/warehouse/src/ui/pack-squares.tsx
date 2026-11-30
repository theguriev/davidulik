import { Check } from 'lucide-react'
import type { Pack } from '@/api/types'
import { t } from '@/i18n'
import { cn } from '@/lib/cn'

/// «Потрібно пачок для комплекту»: one square per pack of the position. An
/// open pack is amber and shows its number; a closed one turns green and
/// shows a check — two signals, so the pair reads without colour too.
export const PackSquares = ({ packs }: { packs: readonly Pack[] }) => {
  const closed = packs.filter((pack) => pack.closedAt !== null).length
  return (
    <ul
      aria-label={t.invoice.packsLabel(closed, packs.length)}
      className="flex flex-wrap items-center gap-1.5"
    >
      {packs.map((pack) => {
        const done = pack.closedAt !== null
        return (
          <li
            key={pack.id}
            aria-label={done ? t.invoice.packClosed(pack.number) : t.invoice.packOpen(pack.number)}
            className={cn(
              'flex size-8 items-center justify-center rounded-[9px] text-caption font-semibold text-text tabular',
              done
                ? 'bg-[color-mix(in_srgb,var(--success)_18%,transparent)] shadow-[inset_0_0_0_1.5px_var(--success)]'
                : 'bg-[color-mix(in_srgb,var(--warning)_16%,transparent)] shadow-[inset_0_0_0_1.5px_var(--warning)]',
            )}
          >
            {done ? <Check aria-hidden="true" className="size-4" strokeWidth={3} /> : pack.number}
          </li>
        )
      })}
    </ul>
  )
}

/// The thin bar under «Видано 3 з 7 пачок».
export const PackProgressBar = ({
  closed,
  total,
  label,
}: {
  closed: number
  total: number
  label: string
}) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={total}
    aria-valuenow={closed}
    className="h-1.5 overflow-hidden rounded-full bg-surface-3"
  >
    <div
      className="h-full rounded-full bg-success transition-[width] duration-300"
      style={{ width: `${total === 0 ? 0 : Math.round((closed / total) * 100)}%` }}
    />
  </div>
)
