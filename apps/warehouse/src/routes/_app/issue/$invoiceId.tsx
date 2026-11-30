import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Check } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { invoiceQuery, useFinishParts, useInvoiceTransition } from '@/api/queries'
import type { Invoice, InvoicePart, Position } from '@/api/types'
import { PackDialog } from '@/app/pack-dialog'
import { errorText } from '@/domain/errors'
import {
  footerAction,
  invoicePositions,
  packProgress,
  positionClosedAt,
  visibleParts,
  type PartFilter,
} from '@/domain/invoices'
import { formatDateTime, t } from '@/i18n'
import { cn } from '@/lib/cn'
import { Button } from '@/ui/button'
import { InlineBanner } from '@/ui/inline-banner'
import { PackProgressBar, PackSquares } from '@/ui/pack-squares'
import { Card, Page, PageHeader } from '@/ui/page'
import { Segmented, type SegmentOption } from '@/ui/segmented'
import { LoadingBlock } from '@/ui/spinner'
import { StatusChip } from '@/ui/status-chip'

export const Route = createFileRoute('/_app/issue/$invoiceId')({
  component: InvoiceScreen,
})

/// Скрін 3.21 / 3.31 — one invoice: who it is for, its parts, and the
/// positions with a square per pack. While it is being issued, a position's
/// row opens «Вікно вибору» and the bar at the bottom finishes a part, then
/// the whole issue. Once issued, the same screen is a read-only record.
function InvoiceScreen() {
  const { invoiceId } = Route.useParams()
  const invoice = useQuery(invoiceQuery(invoiceId))

  if (invoice.isPending) return <LoadingBlock label={t.app.loading} />
  if (invoice.isError) {
    return (
      <Page>
        <BackLink to="/issue/waiting" />
        <InlineBanner
          kind="error"
          message={errorText(invoice.error)}
          action={{ label: t.app.retry, onClick: () => void invoice.refetch() }}
        />
      </Page>
    )
  }
  return <InvoiceView invoice={invoice.data} />
}

const BACK: Record<Invoice['status'], string> = {
  waiting: '/issue/waiting',
  active: '/issue/active',
  done: '/issue/done',
}

const BackLink = ({ to }: { to: string }) => (
  <Link
    to={to}
    className="-ml-2.5 inline-flex h-11 items-center gap-1.5 self-start rounded-[12px] px-2.5 text-caption text-text-2 transition-colors hover:text-text hover:tint-hover"
  >
    <ArrowLeft aria-hidden="true" className="size-4" />
    {t.issue.title}
  </Link>
)

const COLUMNS = 'sm:grid-cols-[minmax(0,1fr)_72px_168px_168px]'

function InvoiceView({ invoice }: { invoice: Invoice }) {
  const partsLabelId = useId()
  const [filter, setFilter] = useState<PartFilter>('all')
  // The id, not the object: the dialog reads the live position off the query.
  const [closingId, setClosingId] = useState<string | null>(null)

  const parts = visibleParts(invoice, filter)
  const positions = parts.flatMap((part) => part.positions)
  const closing = invoicePositions(invoice).find((position) => position.id === closingId) ?? null
  const active = invoice.status === 'active'

  return (
    <>
      <Page className="flex-1">
        <PageHeader
          eyebrow={<BackLink to={BACK[invoice.status]} />}
          title={t.invoice.title(invoice.number)}
          meta={<StatusChip status={invoice.status} />}
        />

        <Card>
          <dl className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
            <Fact label={t.issue.clientFull}>{invoice.clientName}</Fact>
            <Fact label={t.issue.city}>{invoice.city}</Fact>
            <Fact label={t.issue.issuedAt}>{formatDateTime(invoice.issuedAt)}</Fact>
            {invoice.finishedAt ? (
              <Fact label={t.issue.finishedAt}>{formatDateTime(invoice.finishedAt)}</Fact>
            ) : invoice.startedAt ? (
              <Fact label={t.issue.startedAt}>{formatDateTime(invoice.startedAt)}</Fact>
            ) : null}
          </dl>
        </Card>

        {invoice.parts.length > 1 ? (
          <div className="flex flex-col items-start gap-2">
            <span id={partsLabelId} className="text-caption font-medium text-text-2">
              {t.invoice.parts}
            </span>
            <Segmented
              labelledBy={partsLabelId}
              value={parts.length === 1 && filter !== 'all' ? filter : 'all'}
              onChange={setFilter}
              options={partOptions(invoice.parts)}
            />
          </div>
        ) : null}

        <Card className="overflow-hidden">
          <div
            className={`hidden h-10 items-center gap-4 px-5 text-caption text-muted sm:grid ${COLUMNS}`}
          >
            <span>{t.invoice.positionName}</span>
            <span className="text-right">{t.invoice.quantity}</span>
            <span>{t.invoice.packs}</span>
            <span className="text-right">
              {invoice.status === 'done' ? t.invoice.issued : null}
            </span>
          </div>
          {positions.length === 0 ? (
            <InlineBanner
              kind="empty"
              message={t.invoice.noPositions}
              className="sm:border-t sm:border-surface-3"
            />
          ) : (
            <ul aria-label={t.invoice.positions}>
              {positions.map((position) => (
                <PositionRow
                  key={position.id}
                  position={position}
                  canClose={active}
                  onClose={() => setClosingId(position.id)}
                />
              ))}
            </ul>
          )}
        </Card>
      </Page>

      {invoice.status === 'done' ? null : <Footer invoice={invoice} filter={filter} />}

      <PackDialog
        invoiceId={invoice.id}
        position={active ? closing : null}
        onClose={() => setClosingId(null)}
      />
    </>
  )
}

/// «Усі · 1 · 2 · 3», each with its state: a green check once the part is
/// finished, an amber dot until then («В залежності від того чи вона видана
/// цвіт змінюється»).
const partOptions = (parts: readonly InvoicePart[]): SegmentOption<PartFilter>[] => {
  const mark = (finished: boolean): ReactNode =>
    finished ? (
      <Check aria-hidden="true" className="size-4 text-success" strokeWidth={3} />
    ) : (
      <span aria-hidden="true" className="size-2 rounded-full bg-warning" />
    )
  const allFinished = parts.every((part) => part.finishedAt !== null)
  return [
    { value: 'all', label: t.invoice.allParts, mark: allFinished ? mark(true) : null },
    ...parts.map((part) => ({
      value: part.id,
      label: String(part.number),
      ariaLabel: t.invoice.partLabel(part.number, part.finishedAt !== null),
      mark: mark(part.finishedAt !== null),
    })),
  ]
}

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <dt className="text-caption text-muted">{label}</dt>
    <dd className="text-callout text-text tabular">{children}</dd>
  </div>
)

/// One position. Its last cell is what can be done with it: «Закрити позицію»
/// while packs are open, and once the last pack is closed — when that
/// happened («Коли всі пачки закриті змінюється на час закриття позиції»).
function PositionRow({
  position,
  canClose,
  onClose,
}: {
  position: Position
  canClose: boolean
  onClose: () => void
}) {
  const closedAt = positionClosedAt(position)
  return (
    <li
      className={`grid items-center gap-x-4 gap-y-3 border-t border-surface-3 px-5 py-4 first:border-t-0 sm:min-h-[72px] sm:py-2 sm:first:border-t ${COLUMNS}`}
    >
      <span className="font-medium text-text">{position.name}</span>
      <span className="text-text tabular sm:text-right">
        <span className="text-muted sm:hidden">{t.invoice.quantity}: </span>
        {position.quantity}
      </span>
      <PackSquares packs={position.packs} />
      {closedAt ? (
        <span className="flex gap-1.5 tabular sm:flex-col sm:items-end sm:gap-0">
          <span className="text-caption text-muted">{t.invoice.issued}</span>
          <span className="text-caption text-text sm:text-callout">{formatDateTime(closedAt)}</span>
        </span>
      ) : canClose ? (
        <Button className="w-full" onClick={onClose}>
          {t.invoice.closePosition}
        </Button>
      ) : (
        <span />
      )}
    </li>
  )
}

/// The bar pinned to the bottom of an invoice that is not issued yet: how far
/// along it is on the left, the one next step on the right (see
/// `footerAction`). It is disabled — a readable grey slab — until there is
/// something to finish.
function Footer({ invoice, filter }: { invoice: Invoice; filter: PartFilter }) {
  const navigate = useNavigate()
  const start = useInvoiceTransition('start')
  const finishInvoice = useInvoiceTransition('finish')
  const finishParts = useFinishParts()

  const { closed, total } = packProgress(invoicePositions(invoice))
  const action = footerAction(invoice, filter)
  const error = start.error ?? finishInvoice.error ?? finishParts.error

  return (
    <footer className="sticky bottom-0 z-20 border-t border-surface-3 bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-3 px-4 py-4 sm:px-8">
        {error ? <InlineBanner kind="error" message={errorText(error)} /> : null}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-[220px] flex-1 flex-col gap-2 sm:max-w-[300px]">
            <span className="text-caption text-text-2 tabular">
              {invoice.status === 'waiting'
                ? t.invoice.notStarted
                : t.invoice.progress(closed, total)}
              {action.kind === 'wait' ? (
                <span className={cn(action.remaining === 0 && 'font-semibold text-text')}>
                  {' · '}
                  {action.remaining > 0
                    ? t.invoice.remaining(action.remaining)
                    : t.invoice.otherParts}
                </span>
              ) : null}
            </span>
            <PackProgressBar closed={closed} total={total} label={t.issue.packsIssued} />
          </div>

          {invoice.status === 'waiting' ? (
            <Button
              variant="primary"
              large
              busy={start.isPending}
              onClick={() => start.mutate(invoice.id)}
            >
              {start.isPending ? t.issue.starting : t.issue.start}
            </Button>
          ) : action.kind === 'finishInvoice' ? (
            <Button
              variant="primary"
              large
              busy={finishInvoice.isPending}
              onClick={() =>
                finishInvoice.mutate(invoice.id, {
                  onSuccess: () => void navigate({ to: '/issue/done' }),
                })
              }
            >
              {finishInvoice.isPending ? t.invoice.finishing : t.invoice.finishInvoice}
            </Button>
          ) : action.kind === 'finishParts' ? (
            <Button
              variant="primary"
              large
              busy={finishParts.isPending}
              onClick={() => finishParts.mutate(action.partIds)}
            >
              {finishParts.isPending
                ? t.invoice.finishing
                : action.partIds.length > 1
                  ? t.invoice.finishParts(action.partIds.length)
                  : t.invoice.finishPart}
            </Button>
          ) : (
            <Button variant="primary" large disabled>
              {t.invoice.finishPart}
            </Button>
          )}
        </div>
      </div>
    </footer>
  )
}
