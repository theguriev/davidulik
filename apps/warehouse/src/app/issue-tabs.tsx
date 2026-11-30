import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { countsQuery } from '@/api/queries'
import type { InvoiceStatus } from '@/api/types'
import { t } from '@/i18n'

const TABS: readonly Readonly<{ state: InvoiceStatus; to: string; label: string }>[] = [
  { state: 'active', to: '/issue/active', label: t.issue.active },
  { state: 'waiting', to: '/issue/waiting', label: t.issue.waiting },
  { state: 'done', to: '/issue/done', label: t.issue.done },
]

/// The three states of «Видача товару» as a segmented bar of links, each with
/// how many invoices are in it. The current one is surface3, never the accent.
export const IssueTabs = () => {
  const counts = useQuery(countsQuery())
  return (
    <nav
      aria-label={t.issue.tabsLabel}
      className="flex gap-[3px] overflow-x-auto rounded-[14px] bg-surface p-[3px]"
    >
      {TABS.map((tab) => (
        <Link
          key={tab.state}
          to={tab.to}
          activeProps={{ 'aria-current': 'page' }}
          className="group flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[11px] px-3 text-callout font-medium whitespace-nowrap text-text-2 transition-colors hover:text-text data-[status=active]:bg-surface-3 data-[status=active]:font-semibold data-[status=active]:text-text"
        >
          {tab.label}
          {counts.data ? (
            <span className="min-w-[22px] rounded-full bg-surface-2 px-1.5 text-center text-caption leading-[22px] tabular group-data-[status=active]:bg-surface">
              {counts.data[tab.state]}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  )
}
