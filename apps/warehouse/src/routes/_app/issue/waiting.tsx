import { useQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { invoicesQuery, useInvoiceTransition } from '@/api/queries'
import { IssueTabs } from '@/app/issue-tabs'
import { ListState } from '@/app/list-state'
import { errorText } from '@/domain/errors'
import { formatDate, formatTime, t } from '@/i18n'
import { Button } from '@/ui/button'
import { InlineBanner } from '@/ui/inline-banner'
import { Card, Page, PageHeader } from '@/ui/page'

export const Route = createFileRoute('/_app/issue/waiting')({
  component: Waiting,
})

const COLUMNS = 'sm:grid-cols-[72px_minmax(0,1fr)_112px_116px_164px]'

/// Скрін 3.1 — invoices waiting to be issued, oldest first. «Почати видачу»
/// takes the invoice into work and opens it.
function Waiting() {
  const navigate = useNavigate()
  const invoices = useQuery(invoicesQuery('waiting'))
  const start = useInvoiceTransition('start')

  return (
    <Page>
      <PageHeader title={t.issue.title} />
      <IssueTabs />
      {start.isError ? <InlineBanner kind="error" message={errorText(start.error)} /> : null}
      <ListState query={invoices} emptyMessage={t.issue.emptyWaiting}>
        {(rows) => (
          <Card className="overflow-hidden">
            <div
              className={`hidden h-10 items-center gap-4 px-5 text-caption text-muted sm:grid ${COLUMNS}`}
            >
              <span>{t.issue.invoice}</span>
              <span>{t.issue.client}</span>
              <span>{t.issue.city}</span>
              <span>{t.issue.issuedAt}</span>
              <span />
            </div>
            <ul>
              {rows.map((invoice) => (
                <li
                  key={invoice.id}
                  className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-t border-surface-3 px-5 py-3.5 first:border-t-0 sm:min-h-[72px] sm:py-2 sm:first:border-t ${COLUMNS}`}
                >
                  <span className="font-semibold text-text tabular">№{invoice.number}</span>
                  <span className="col-start-1 text-text sm:col-start-auto">
                    {invoice.clientName}
                  </span>
                  <span className="col-start-1 text-text-2 sm:col-start-auto">{invoice.city}</span>
                  <span className="col-start-1 flex gap-1.5 tabular sm:col-start-auto sm:flex-col sm:gap-0">
                    <span className="text-caption text-muted sm:text-callout sm:text-text">
                      {formatDate(invoice.issuedAt)}
                    </span>
                    <span className="text-caption text-muted">{formatTime(invoice.issuedAt)}</span>
                  </span>
                  <Button
                    className="col-start-2 row-span-4 row-start-1 sm:col-start-auto sm:row-span-1 sm:row-start-auto"
                    busy={start.isPending && start.variables === invoice.id}
                    disabled={start.isPending}
                    onClick={() =>
                      start.mutate(invoice.id, {
                        onSuccess: () =>
                          void navigate({
                            to: '/issue/$invoiceId',
                            params: { invoiceId: invoice.id },
                          }),
                      })
                    }
                  >
                    {start.isPending && start.variables === invoice.id
                      ? t.issue.starting
                      : t.issue.start}
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </ListState>
    </Page>
  )
}
