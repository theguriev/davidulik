import { useQuery } from '@tanstack/react-query'
import { Link2, Link2Off, PackageOpen } from 'lucide-react'
import { useState } from 'react'
import { linkedSupplyQuery, suppliesQuery, useLinkSupply } from '@/api/queries'
import { errorText } from '@/domain/errors'
import { formatDay } from '@/domain/supplies'
import { t } from '@/i18n'
import { Button } from '@/ui/button'
import { InlineBanner } from '@/ui/inline-banner'
import { Modal } from '@/ui/overlays'
import { PageHeader } from '@/ui/page'
import { LoadingBlock } from '@/ui/spinner'
import { SupplyStatusChip } from '@/ui/supply-status-chip'
import { ChoiceButton } from './choice-button'
import { IssueTabs } from './issue-tabs'

/// The head of every tab of «Видача товару» (Скрін 3.1): the title, «Привязане
/// постачання за (дата)» once one is linked, «Додаткова дія» on the right, and
/// the three tabs under it.
export const IssueHeader = () => {
  const linked = useQuery(linkedSupplyQuery())
  const [open, setOpen] = useState(false)

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <PageHeader title={t.issue.title} />
          {linked.data ? (
            <p className="flex items-center gap-1.5 text-callout font-medium text-text-2 tabular">
              <Link2 aria-hidden="true" className="size-4 text-success" />
              {t.issue.linkedSupply(formatDay(linked.data.arrivesOn))}
            </p>
          ) : null}
        </div>
        <Button onClick={() => setOpen(true)}>{t.issue.moreActions}</Button>
      </div>
      <IssueTabs />
      {open ? (
        <SupplyLinkDialog linkedId={linked.data?.id ?? null} onClose={() => setOpen(false)} />
      ) : null}
    </>
  )
}

/// «Вікно вибору»: link a supply (then pick which) or unlink the current one.
function SupplyLinkDialog({ linkedId, onClose }: { linkedId: string | null; onClose: () => void }) {
  const [step, setStep] = useState<'choice' | 'pick'>('choice')
  const link = useLinkSupply()

  return (
    <Modal
      open
      onOpenChange={(open) => (open ? undefined : onClose())}
      title={step === 'pick' ? t.issue.pickSupplyTitle : t.issue.choiceTitle}
      description={step === 'pick' ? t.issue.pickSupplyHint : undefined}
    >
      {link.isError ? <InlineBanner kind="error" message={errorText(link.error)} /> : null}
      {step === 'choice' ? (
        <>
          <div className="flex flex-col gap-2.5">
            <ChoiceButton primary icon={<Link2 />} onClick={() => setStep('pick')}>
              {t.issue.linkSupply}
            </ChoiceButton>
            {linkedId ? (
              <ChoiceButton
                icon={<Link2Off />}
                busy={link.isPending}
                onClick={() => link.mutate(null, { onSuccess: onClose })}
              >
                {link.isPending ? t.issue.unlinking : t.issue.unlinkSupply}
              </ChoiceButton>
            ) : null}
          </div>
          <Button variant="quiet" onClick={onClose}>
            {t.app.cancel}
          </Button>
        </>
      ) : (
        <>
          <SupplyPicker
            linkedId={linkedId}
            busyId={link.isPending ? link.variables : null}
            onPick={(id) => link.mutate(id, { onSuccess: onClose })}
          />
          <Button variant="quiet" onClick={() => setStep('choice')}>
            {t.app.back}
          </Button>
        </>
      )}
    </Modal>
  )
}

function SupplyPicker({
  linkedId,
  busyId,
  onPick,
}: {
  linkedId: string | null
  busyId: string | null | undefined
  onPick: (id: string) => void
}) {
  const supplies = useQuery(suppliesQuery())
  if (supplies.isPending) return <LoadingBlock label={t.app.loading} />
  if (supplies.isError) return <InlineBanner kind="error" message={errorText(supplies.error)} />
  if (supplies.data.length === 0) return <InlineBanner kind="empty" message={t.issue.noSupplies} />

  return (
    <ul className="flex flex-col gap-2">
      {supplies.data.map((supply) => {
        const current = supply.id === linkedId
        return (
          <li key={supply.id}>
            <button
              type="button"
              disabled={current || Boolean(busyId)}
              aria-current={current || undefined}
              onClick={() => onPick(supply.id)}
              className="flex min-h-16 w-full items-center gap-3.5 rounded-[14px] bg-surface-2 px-4 py-2.5 text-left shadow-[inset_0_0_0_1px_var(--surface-3)] transition-[filter] hover:brightness-[0.97] active:brightness-95 disabled:cursor-default disabled:hover:brightness-100 aria-[current]:shadow-[inset_0_0_0_1.5px_var(--success)]"
            >
              <PackageOpen
                aria-hidden="true"
                className="size-6 shrink-0 stroke-[1.75] text-text-2"
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-callout font-semibold text-text tabular">
                  {t.issue.pickSupply(formatDay(supply.arrivesOn))}
                </span>
                <span className="text-caption text-muted tabular">
                  {current
                    ? t.receiving.linked
                    : t.receiving.receivedOf(supply.received, supply.expected)}
                </span>
              </span>
              {busyId === supply.id ? null : <SupplyStatusChip status={supply.status} />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
