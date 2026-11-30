import { useState } from 'react'
import { useSetReceived } from '@/api/queries'
import type { SupplyItem } from '@/api/types'
import { errorText } from '@/domain/errors'
import { t } from '@/i18n'
import { Button } from '@/ui/button'
import { InlineBanner } from '@/ui/inline-banner'
import { Modal } from '@/ui/overlays'
import { Stepper } from '@/ui/stepper'

/// «Обрати» on a supply line: set how many arrived in one go (a whole stack,
/// or a miscount fixed), or take back the last mark.
export const SupplyItemDialog = ({
  item,
  onClose,
}: {
  item: SupplyItem | null
  onClose: () => void
}) => (item ? <ItemActions key={item.id} item={item} onClose={onClose} /> : null)

function ItemActions({ item, onClose }: { item: SupplyItem; onClose: () => void }) {
  const [value, setValue] = useState(item.received)
  const save = useSetReceived()
  const unmarking = save.isPending && save.variables?.received === item.received - 1

  return (
    <Modal
      open
      onOpenChange={(open) => (open ? undefined : onClose())}
      title={t.receiving.chooseTitle}
      description={[item.name, item.color, item.number].filter(Boolean).join(' · ')}
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate({ itemId: item.id, received: value }, { onSuccess: onClose })
        }}
      >
        <Stepper
          label={t.receiving.setCountLabel}
          hint={t.receiving.setCountHint(item.quantity)}
          value={value}
          min={0}
          max={99_999}
          onChange={setValue}
        />
        {save.isError ? <InlineBanner kind="error" message={errorText(save.error)} /> : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="danger"
            className="-ml-3.5"
            disabled={item.received === 0 || save.isPending}
            busy={unmarking}
            onClick={() =>
              save.mutate({ itemId: item.id, received: item.received - 1 }, { onSuccess: onClose })
            }
          >
            {t.receiving.unmarkOne}
          </Button>
          <div className="flex gap-2">
            <Button variant="quiet" onClick={onClose}>
              {t.app.cancel}
            </Button>
            <Button
              type="submit"
              variant="primary"
              busy={save.isPending && !unmarking}
              disabled={value === item.received}
            >
              {t.receiving.setCount}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
