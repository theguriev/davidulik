import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { invoicesQuery, useInvoiceTransition } from '@/api/queries'
import type { InvoiceSummary } from '@/api/types'
import { IssueTabs } from '@/app/issue-tabs'
import { ListState } from '@/app/list-state'
import { errorText } from '@/domain/errors'
import { formatDateTime, t } from '@/i18n'
import { Button, buttonClass } from '@/ui/button'
import { InlineBanner } from '@/ui/inline-banner'
import { ConfirmDialog } from '@/ui/overlays'
import { PackProgressBar } from '@/ui/pack-squares'
import { Card, Page, PageHeader } from '@/ui/page'
import { StatusChip } from '@/ui/status-chip'

export const Route = createFileRoute('/_app/issue/active')({
  component: Active,
})

/// Скрін 3.2 — issues in progress. There are only ever a few, so each is a
/// card with its progress rather than a table row: «Продовжити видачу» is the
/// screen's action, «Скасувати видачу» asks first — it undoes the work.
function Active() {
  const invoices = useQuery(invoicesQuery('active'))
  const cancel = useInvoiceTransition('cancel')
  const [cancelling, setCancelling] = useState<InvoiceSummary | null>(null)

  return (
    <Page>
      <PageHeader title={t.issue.title} />
      <IssueTabs />
      <ListState query={invoices} emptyMessage={t.issue.emptyActive}>
        {(rows) => (
          <ul className="flex flex-col gap-4">
            {rows.map((invoice) => (
              <li key={invoice.id}>
                <Card className="flex flex-col gap-5 rounded-[20px] p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <h2 className="text-heading font-bold text-text tabular">
                        {t.invoice.title(invoice.number)}
                      </h2>
                      <p className="text-callout text-text-2">
                        {invoice.clientName} · {invoice.city}
                      </p>
                    </div>
                    <StatusChip status="active" />
                  </div>
                  <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <Fact label={t.issue.issuedAt}>{formatDateTime(invoice.issuedAt)}</Fact>
                    {invoice.startedAt ? (
                      <Fact label={t.issue.startedAt}>{formatDateTime(invoice.startedAt)}</Fact>
                    ) : null}
                    <Fact label={t.issue.packsIssued}>
                      {t.issue.packsOf(invoice.packsClosed, invoice.packsTotal)}
                    </Fact>
                  </dl>
                  <PackProgressBar
                    closed={invoice.packsClosed}
                    total={invoice.packsTotal}
                    label={t.issue.packsIssued}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button
                      variant="danger"
                      className="-ml-3.5"
                      onClick={() => setCancelling(invoice)}
                    >
                      {t.issue.cancelIssue}
                    </Button>
                    <Link
                      to="/issue/$invoiceId"
                      params={{ invoiceId: invoice.id }}
                      className={buttonClass({ variant: 'primary' })}
                    >
                      {t.issue.continue}
                    </Link>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </ListState>

      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCancelling(null)
            cancel.reset()
          }
        }}
        title={cancelling ? t.issue.cancelTitle(cancelling.number) : ''}
        message={t.issue.cancelMessage}
        confirmLabel={t.issue.cancelConfirm}
        cancelLabel={t.issue.cancelKeep}
        busy={cancel.isPending}
        error={
          cancel.isError ? <InlineBanner kind="error" message={errorText(cancel.error)} /> : null
        }
        onConfirm={() => {
          if (cancelling) cancel.mutate(cancelling.id, { onSuccess: () => setCancelling(null) })
        }}
      />
    </Page>
  )
}

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-0.5">
    <dt className="text-caption text-muted">{label}</dt>
    <dd className="text-callout text-text tabular">{children}</dd>
  </div>
)
