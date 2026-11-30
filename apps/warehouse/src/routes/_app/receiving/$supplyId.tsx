import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, Link2 } from 'lucide-react'
import { useState } from 'react'
import { supplyQuery, useAcceptSupply, useMarkSupplyItem } from '@/api/queries'
import type { Supply, SupplyItem } from '@/api/types'
import { SupplyItemDialog } from '@/app/supply-item-dialog'
import { errorText } from '@/domain/errors'
import {
  filterItems,
  formatDay,
  receivedSplit,
  supplyShortage,
  supplyTotals,
  type ItemFilter,
} from '@/domain/supplies'
import { formatDateTime, t } from '@/i18n'
import { cn } from '@/lib/cn'
import { Button } from '@/ui/button'
import { Field } from '@/ui/field'
import { InlineBanner } from '@/ui/inline-banner'
import { ConfirmDialog } from '@/ui/overlays'
import { PackProgressBar } from '@/ui/pack-squares'
import { Card, Page, PageHeader } from '@/ui/page'
import { LoadingBlock } from '@/ui/spinner'
import { SupplyStatusChip } from '@/ui/supply-status-chip'

export const Route = createFileRoute('/_app/receiving/$supplyId')({
  component: SupplyScreen,
})

const BackLink = () => (
  <Link
    to="/receiving"
    className="-ml-2.5 inline-flex h-11 items-center gap-1.5 self-start rounded-[12px] px-2.5 text-caption text-text-2 transition-colors hover:text-text hover:tint-hover"
  >
    <ArrowLeft aria-hidden="true" className="size-4" />
    {t.receiving.back}
  </Link>
)

/// Скрін 4.1 — «Постачання за (дата)»: the check of one supply, line by line.
function SupplyScreen() {
  const { supplyId } = Route.useParams()
  const supply = useQuery(supplyQuery(supplyId))

  if (supply.isPending) return <LoadingBlock label={t.app.loading} />
  if (supply.isError) {
    return (
      <Page>
        <BackLink />
        <InlineBanner
          kind="error"
          message={errorText(supply.error)}
          action={{ label: t.app.retry, onClick: () => void supply.refetch() }}
        />
      </Page>
    )
  }
  return <SupplyView supply={supply.data} />
}

/// Назва · Колір · Номер · Кількість · Дія · Додаткові дії
const COLUMNS =
  'sm:grid-cols-[minmax(0,1fr)_minmax(0,104px)_minmax(0,88px)_minmax(96px,auto)_176px_104px]'

const NO_FILTER: ItemFilter = { name: '', color: '', number: '' }

function SupplyView({ supply }: { supply: Supply }) {
  const [filter, setFilter] = useState<ItemFilter>(NO_FILTER)
  const [choosingId, setChoosingId] = useState<string | null>(null)
  const mark = useMarkSupplyItem()
  const open = supply.status !== 'accepted'
  const rows = filterItems(supply.items, filter)
  const choosing = supply.items.find((item) => item.id === choosingId) ?? null

  return (
    <>
      <Page className="flex-1">
        <PageHeader
          eyebrow={<BackLink />}
          title={t.receiving.supplyTitle(formatDay(supply.arrivesOn))}
          meta={
            <>
              <SupplyStatusChip status={supply.status} />
              {supply.linked ? (
                <span className="inline-flex items-center gap-1 text-caption font-medium text-text-2">
                  <Link2 aria-hidden="true" className="size-3.5 text-success" />
                  {t.receiving.linked}
                </span>
              ) : null}
            </>
          }
        />

        {supply.acceptedAt ? (
          <InlineBanner
            kind="done"
            message={t.receiving.acceptedNote(formatDateTime(supply.acceptedAt))}
          />
        ) : null}

        {supply.items.length > 0 ? (
          <search
            aria-label={t.receiving.filterLabel}
            className="grid grid-cols-3 gap-3 [--well:var(--surface)] sm:max-w-[560px]"
          >
            <Field
              label={t.receiving.name}
              type="search"
              value={filter.name}
              onChange={(event) => setFilter({ ...filter, name: event.target.value })}
            />
            <Field
              label={t.receiving.color}
              type="search"
              value={filter.color}
              onChange={(event) => setFilter({ ...filter, color: event.target.value })}
            />
            <Field
              label={t.receiving.number}
              type="search"
              value={filter.number}
              onChange={(event) => setFilter({ ...filter, number: event.target.value })}
            />
          </search>
        ) : null}

        {mark.isError ? <InlineBanner kind="error" message={errorText(mark.error)} /> : null}

        <Card className="overflow-hidden">
          <div
            className={`hidden h-10 items-center gap-4 px-5 text-caption text-muted sm:grid ${COLUMNS}`}
          >
            <span>{t.receiving.name}</span>
            <span>{t.receiving.color}</span>
            <span>{t.receiving.number}</span>
            <span>{t.receiving.quantity}</span>
            <span>{open ? t.receiving.action : null}</span>
            <span>{open ? t.receiving.more : null}</span>
          </div>
          {rows.length === 0 ? (
            <InlineBanner
              kind="empty"
              message={supply.items.length === 0 ? t.receiving.noItems : t.receiving.nothingFound}
              className="sm:border-t sm:border-surface-3"
            />
          ) : (
            <ul>
              {rows.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  open={open}
                  marking={mark.isPending && mark.variables === item.id}
                  onMark={() => {
                    mark.reset()
                    mark.mutate(item.id)
                  }}
                  onChoose={() => setChoosingId(item.id)}
                />
              ))}
            </ul>
          )}
        </Card>
      </Page>

      {open ? <Footer supply={supply} /> : null}

      <SupplyItemDialog item={open ? choosing : null} onClose={() => setChoosingId(null)} />
    </>
  )
}

const Muted = ({ value }: { value: string | null }) =>
  value ? <span className="text-text-2">{value}</span> : <span className="text-muted">—</span>

/// One line of the supply. On a phone the cells stack, each with its name.
function ItemRow({
  item,
  open,
  marking,
  onMark,
  onChoose,
}: {
  item: SupplyItem
  open: boolean
  marking: boolean
  onMark: () => void
  onChoose: () => void
}) {
  return (
    <li
      className={`grid items-center gap-x-4 gap-y-2 border-t border-surface-3 px-5 py-4 first:border-t-0 sm:min-h-[72px] sm:py-2 sm:first:border-t ${COLUMNS}`}
    >
      <span className="flex min-w-0 flex-col">
        <span className="font-medium text-text">{item.name}</span>
        {item.issuedFromNew > 0 ? (
          <span className="text-caption text-muted tabular">
            {t.receiving.issuedFromNew(item.issuedFromNew)}
          </span>
        ) : null}
      </span>
      <span className="flex gap-1.5 text-callout sm:block">
        <span className="text-muted sm:hidden">{t.receiving.color}:</span>
        <Muted value={item.color} />
      </span>
      <span className="flex gap-1.5 text-callout tabular sm:block">
        <span className="text-muted sm:hidden">{t.receiving.number}:</span>
        <Muted value={item.number} />
      </span>
      <ReceivedCell item={item} />
      {open ? (
        <>
          <Button className="w-full" busy={marking} onClick={onMark}>
            {t.receiving.markOne}
          </Button>
          <Button variant="quiet" className="w-full sm:px-3" onClick={onChoose}>
            {t.receiving.choose}
          </Button>
        </>
      ) : null}
    </li>
  )
}

/// «Кількість» of a supply line: red — not marked yet, green — marked,
/// violet — marked beyond what was expected. Each number also carries its
/// meaning for a screen reader, so colour is not the only signal.
function ReceivedCell({ item }: { item: SupplyItem }) {
  const { remaining, received, surplus } = receivedSplit(item)
  const chip =
    'inline-flex h-8 min-w-9 items-center justify-center rounded-[9px] px-2 text-callout font-semibold text-text tabular'
  const parts = [
    remaining > 0 ? t.receiving.remainingLabel(remaining) : null,
    received > 0 ? t.receiving.receivedLabel(received) : null,
    surplus > 0 ? t.receiving.surplusLabel(surplus) : null,
  ].filter(Boolean)
  return (
    <span className="flex items-center gap-2">
      <span className="text-muted sm:hidden">{t.receiving.quantity}:</span>
      <span role="img" aria-label={parts.join(', ')} className="flex items-center gap-1">
        {remaining > 0 ? (
          <span
            className={cn(
              chip,
              'bg-[color-mix(in_srgb,var(--danger)_14%,transparent)] shadow-[inset_0_0_0_1.5px_var(--danger)]',
            )}
          >
            {remaining}
          </span>
        ) : null}
        {received > 0 ? (
          <span
            className={cn(
              chip,
              'bg-[color-mix(in_srgb,var(--success)_18%,transparent)] shadow-[inset_0_0_0_1.5px_var(--success)]',
            )}
          >
            {received}
          </span>
        ) : null}
        {surplus > 0 ? (
          <span
            className={cn(
              chip,
              'bg-[color-mix(in_srgb,var(--surplus)_18%,transparent)] shadow-[inset_0_0_0_1.5px_var(--surplus)]',
            )}
          >
            {surplus}
          </span>
        ) : null}
      </span>
    </span>
  )
}

/// How far the check has gone, and «Завершити прийом». With lines still
/// short it asks first — the marks cannot be changed afterwards.
function Footer({ supply }: { supply: Supply }) {
  const accept = useAcceptSupply()
  const [confirming, setConfirming] = useState(false)
  const { received, expected, surplus } = supplyTotals(supply.items)
  const short = supplyShortage(supply.items)

  const finish = () => accept.mutate(supply.id, { onSuccess: () => setConfirming(false) })

  return (
    <footer className="sticky bottom-0 z-20 border-t border-surface-3 bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-3 px-4 py-4 sm:px-8">
        {accept.isError && !confirming ? (
          <InlineBanner kind="error" message={errorText(accept.error)} />
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-[220px] flex-1 flex-col gap-2 sm:max-w-[300px]">
            <span className="text-caption text-text-2 tabular">
              {t.receiving.totals(received, expected)}
              {short > 0 ? (
                <span className="font-semibold text-text">
                  {' · '}
                  {t.receiving.short(short)}
                </span>
              ) : null}
              {surplus > 0 ? (
                <>
                  {' · '}
                  {t.receiving.surplusLabel(surplus)}
                </>
              ) : null}
            </span>
            <PackProgressBar closed={received} total={expected} label={t.receiving.progress} />
          </div>
          <Button
            variant="primary"
            large
            busy={accept.isPending}
            onClick={() => (short > 0 ? setConfirming(true) : finish())}
          >
            {accept.isPending ? t.receiving.accepting : t.receiving.accept}
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t.receiving.acceptShortTitle}
        message={t.receiving.acceptShortMessage(short)}
        confirmLabel={t.receiving.acceptConfirm}
        cancelLabel={t.receiving.acceptKeep}
        onConfirm={finish}
        busy={accept.isPending}
        error={
          accept.isError ? <InlineBanner kind="error" message={errorText(accept.error)} /> : null
        }
      />
    </footer>
  )
}
