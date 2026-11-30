import { useState } from 'react'
import { useSetNewQuantity } from '@/api/queries'
import type { Position } from '@/api/types'
import { errorText } from '@/domain/errors'
import { t } from '@/i18n'
import { Button } from '@/ui/button'
import { InlineBanner } from '@/ui/inline-banner'
import { Modal } from '@/ui/overlays'
import { Stepper } from '@/ui/stepper'

/// The quantity cell of a position, tapped: «скільки з загальної кількості
/// нове». The rest is what was already on the shelf; the cell then splits
/// into a grey and a green number.
export const NewQuantityDialog = ({
  position,
  hasSupply,
  onClose,
}: {
  position: Position | null
  hasSupply: boolean
  onClose: () => void
}) =>
  position ? (
    <NewQuantityForm
      key={position.id}
      position={position}
      hasSupply={hasSupply}
      onClose={onClose}
    />
  ) : null

function NewQuantityForm({
  position,
  hasSupply,
  onClose,
}: {
  position: Position
  hasSupply: boolean
  onClose: () => void
}) {
  const [value, setValue] = useState(position.newQuantity)
  const save = useSetNewQuantity()
  const blocked = value > 0 && !hasSupply

  return (
    <Modal
      open
      onOpenChange={(open) => (open ? undefined : onClose())}
      title={t.invoice.newTitle}
      description={t.invoice.newSubtitle(position.name, position.quantity)}
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (blocked) return
          save.mutate({ positionId: position.id, newQuantity: value }, { onSuccess: onClose })
        }}
      >
        <Stepper
          label={t.invoice.newCount}
          hint={`${t.invoice.oldStock}: ${position.quantity - value}`}
          value={value}
          min={0}
          max={position.quantity}
          onChange={setValue}
        />
        {blocked ? <InlineBanner kind="warning" message={t.invoice.needSupply} /> : null}
        {save.isError ? <InlineBanner kind="error" message={errorText(save.error)} /> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>
            {t.app.cancel}
          </Button>
          <Button
            type="submit"
            variant="primary"
            busy={save.isPending}
            disabled={blocked || value === position.newQuantity}
          >
            {save.isPending ? t.invoice.saving : t.invoice.save}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
