import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { invoicesQuery } from '@/api/queries'
import { IssueTabs } from '@/app/issue-tabs'
import { ListState } from '@/app/list-state'
import { formatDate, formatTime, t } from '@/i18n'
import { Card, Page, PageHeader } from '@/ui/page'

export const Route = createFileRoute('/_app/issue/done')({
  component: Done,
})

const COLUMNS = 'sm:grid-cols-[72px_minmax(0,1fr)_112px_108px_108px_20px]'

/// Скрін 3.3 — issued invoices, newest first. The whole row opens the invoice.
function Done() {
  const invoices = useQuery(invoicesQuery('done'))

  return (
    <Page>
      <PageHeader title={t.issue.title} />
      <IssueTabs />
      <ListState query={invoices} emptyMessage={t.issue.emptyDone}>
        {(rows) => (
          <Card className="overflow-hidden">
            <div
              className={`hidden h-10 items-center gap-4 px-5 text-caption text-muted sm:grid ${COLUMNS}`}
            >
              <span>{t.issue.invoice}</span>
              <span>{t.issue.client}</span>
              <span>{t.issue.city}</span>
              <span>{t.issue.issuedAt}</span>
              <span>{t.issue.finishedAt}</span>
              <span />
            </div>
            <ul>
              {rows.map((invoice) => (
                <li
                  key={invoice.id}
                  className="border-t border-surface-3 first:border-t-0 sm:first:border-t"
                >
                  <Link
                    to="/issue/$invoiceId"
                    params={{ invoiceId: invoice.id }}
                    aria-label={t.issue.open(invoice.number)}
                    className={`grid grid-cols-[minmax(0,1fr)_20px] items-center gap-x-4 gap-y-1 px-5 py-3.5 transition-colors hover:tint-hover sm:min-h-[72px] sm:py-2 ${COLUMNS}`}
                  >
                    <span className="font-semibold text-text tabular">№{invoice.number}</span>
                    <span className="col-start-1 text-text sm:col-start-auto">
                      {invoice.clientName}
                    </span>
                    <span className="col-start-1 text-text-2 sm:col-start-auto">
                      {invoice.city}
                    </span>
                    <When iso={invoice.issuedAt} label={t.issue.issuedAt} />
                    {invoice.finishedAt ? (
                      <When iso={invoice.finishedAt} label={t.issue.finishedAt} />
                    ) : (
                      <span />
                    )}
                    <ChevronRight
                      aria-hidden="true"
                      className="col-start-2 row-span-5 row-start-1 size-5 text-muted sm:col-start-auto sm:row-span-1 sm:row-start-auto"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </ListState>
    </Page>
  )
}

/// A date over its time in a column; on a phone, one quiet line with the
/// column's name in front, since the header row is gone there.
const When = ({ iso, label }: { iso: string; label: string }) => (
  <span className="col-start-1 flex gap-1.5 text-caption text-muted tabular sm:col-start-auto sm:flex-col sm:gap-0">
    <span className="sm:hidden">{label}:</span>
    <span className="sm:text-callout sm:text-text">{formatDate(iso)}</span>
    <span>{formatTime(iso)}</span>
  </span>
)
