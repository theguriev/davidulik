import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Link2 } from 'lucide-react'
import { useState } from 'react'
import { suppliesQuery } from '@/api/queries'
import { AddSupplyDialog } from '@/app/add-supply-dialog'
import { ListState } from '@/app/list-state'
import { formatDay } from '@/domain/supplies'
import { t } from '@/i18n'
import { Button, buttonClass } from '@/ui/button'
import { Card, Page, PageHeader } from '@/ui/page'
import { SupplyStatusChip } from '@/ui/supply-status-chip'

export const Route = createFileRoute('/_app/receiving/')({
  component: Receiving,
})

/// Дія · Дата постачання товару · Статус · Прийнято
const COLUMNS = 'sm:grid-cols-[148px_minmax(0,1fr)_160px_minmax(0,180px)]'

/// Скрін 4 — «Прийом товару»: every supply, latest arrival first.
/// «Очікується» turns into «Приймається» on the day of arrival by itself;
/// «До звірки» opens the supply to check it line by line (Скрін 4.1).
function Receiving() {
  const supplies = useQuery(suppliesQuery())
  const [adding, setAdding] = useState(false)

  return (
    <Page>
      <div className="flex flex-col items-start gap-4">
        <PageHeader title={t.receiving.title} />
        <Button variant="primary" onClick={() => setAdding(true)}>
          {t.receiving.add}
        </Button>
      </div>

      <ListState query={supplies} emptyMessage={t.receiving.empty}>
        {(rows) => (
          <Card className="overflow-hidden">
            <div
              className={`hidden h-10 items-center gap-4 px-5 text-caption text-muted sm:grid ${COLUMNS}`}
            >
              <span>{t.receiving.action}</span>
              <span>{t.receiving.arrivesOn}</span>
              <span>{t.receiving.status}</span>
              <span>{t.receiving.progress}</span>
            </div>
            <ul>
              {rows.map((supply) => (
                <li
                  key={supply.id}
                  className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 border-t border-surface-3 px-5 py-3.5 first:border-t-0 sm:min-h-[72px] sm:py-2 sm:first:border-t ${COLUMNS}`}
                >
                  <span className="font-semibold text-text tabular sm:col-start-2 sm:row-start-1 sm:font-normal">
                    {formatDay(supply.arrivesOn)}
                  </span>
                  <span className="col-start-1 sm:col-start-3 sm:row-start-1">
                    <SupplyStatusChip status={supply.status} />
                  </span>
                  <span className="col-start-1 flex flex-col text-caption text-text-2 tabular sm:col-start-4 sm:row-start-1">
                    <span>
                      <span className="sm:hidden">{t.receiving.progress}: </span>
                      {t.receiving.receivedOf(supply.received, supply.expected)}
                      {supply.surplus > 0 ? ` · ${t.receiving.surplusLabel(supply.surplus)}` : null}
                    </span>
                    {supply.linked ? (
                      <span className="inline-flex items-center gap-1 text-text">
                        <Link2 aria-hidden="true" className="size-3.5 text-success" />
                        {t.receiving.linked}
                      </span>
                    ) : null}
                  </span>
                  <Link
                    to="/receiving/$supplyId"
                    params={{ supplyId: supply.id }}
                    className={buttonClass({
                      className:
                        'col-start-2 row-span-3 row-start-1 sm:col-start-1 sm:row-span-1 sm:w-full',
                    })}
                  >
                    {t.receiving.check}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </ListState>

      <AddSupplyDialog open={adding} onClose={() => setAdding(false)} />
    </Page>
  )
}
