import { useNavigate } from '@tanstack/react-router'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useCreateSupply } from '@/api/queries'
import { errorText } from '@/domain/errors'
import { localToday } from '@/domain/supplies'
import { t } from '@/i18n'
import { Button, IconButton } from '@/ui/button'
import { Field } from '@/ui/field'
import { InlineBanner } from '@/ui/inline-banner'
import { Modal } from '@/ui/overlays'

type Draft = Readonly<{
  key: number
  name: string
  color: string
  number: string
  quantity: string
}>

const blank = (key: number): Draft => ({ key, name: '', color: '', number: '', quantity: '1' })

const quantityOf = (draft: Draft): number | null => {
  const n = Number(draft.quantity)
  return Number.isInteger(n) && n >= 1 && n <= 99_999 ? n : null
}

/// «Додати постачання»: the day it arrives and its lines. Only the name and
/// the quantity are required; colour and number are kept apart from the name
/// so each can be filtered on later. A new supply opens at once for the check.
export const AddSupplyDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) =>
  open ? <AddSupplyForm onClose={onClose} /> : null

function AddSupplyForm({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const create = useCreateSupply()
  const [arrivesOn, setArrivesOn] = useState(localToday)
  const [items, setItems] = useState<readonly Draft[]>(() => [blank(1)])
  const [nextKey, setNextKey] = useState(2)
  const [checked, setChecked] = useState(false)

  const update = (key: number, patch: Partial<Omit<Draft, 'key'>>) =>
    setItems(items.map((item) => (item.key === key ? { ...item, ...patch } : item)))

  const valid =
    arrivesOn !== '' && items.every((item) => item.name.trim() !== '' && quantityOf(item) !== null)

  return (
    <Modal
      open
      wide
      onOpenChange={(isOpen) => (isOpen ? undefined : onClose())}
      title={t.receiving.addTitle}
      description={t.receiving.addSubtitle}
    >
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          setChecked(true)
          if (!valid) return
          create.mutate(
            {
              arrivesOn,
              items: items.map((item) => ({
                name: item.name.trim(),
                color: item.color.trim() || null,
                number: item.number.trim() || null,
                quantity: quantityOf(item) ?? 1,
              })),
            },
            {
              onSuccess: (supply) => {
                onClose()
                void navigate({ to: '/receiving/$supplyId', params: { supplyId: supply.id } })
              },
            },
          )
        }}
      >
        <Field
          label={t.receiving.arrivesOn}
          type="date"
          required
          value={arrivesOn}
          onChange={(event) => setArrivesOn(event.target.value)}
          error={checked && arrivesOn === '' ? t.receiving.dateRequired : undefined}
          className="sm:max-w-[240px]"
        />

        <ol className="flex flex-col gap-3">
          {items.map((item, index) => (
            <li key={item.key}>
              <div
                role="group"
                aria-labelledby={`supply-item-${item.key}`}
                className="flex flex-col gap-3 rounded-[16px] bg-surface-2 p-4 [--well:var(--surface)]"
              >
                <div className="flex min-h-8 items-center justify-between gap-2">
                  <span
                    id={`supply-item-${item.key}`}
                    className="text-callout font-semibold text-text"
                  >
                    {t.receiving.item(index + 1)}
                  </span>
                  {items.length > 1 ? (
                    <IconButton
                      label={t.receiving.removeItem(index + 1)}
                      className="-my-1.5 -mr-2"
                      onClick={() => setItems(items.filter((other) => other.key !== item.key))}
                    >
                      <Trash2 className="size-[18px]" />
                    </IconButton>
                  ) : null}
                </div>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_88px]">
                  <Field
                    label={t.receiving.name}
                    value={item.name}
                    required
                    maxLength={200}
                    autoComplete="off"
                    onChange={(event) => update(item.key, { name: event.target.value })}
                    error={
                      checked && item.name.trim() === '' ? t.receiving.nameRequired : undefined
                    }
                  />
                  <Field
                    label={t.receiving.color}
                    value={item.color}
                    maxLength={128}
                    autoComplete="off"
                    onChange={(event) => update(item.key, { color: event.target.value })}
                  />
                  <Field
                    label={t.receiving.number}
                    value={item.number}
                    maxLength={128}
                    autoComplete="off"
                    onChange={(event) => update(item.key, { number: event.target.value })}
                  />
                  <Field
                    label={t.receiving.quantity}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    required
                    value={item.quantity}
                    onChange={(event) => update(item.key, { quantity: event.target.value })}
                    error={
                      checked && quantityOf(item) === null ? t.receiving.quantityInvalid : undefined
                    }
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>

        <Button
          variant="quiet"
          icon={<Plus className="size-[18px]" />}
          className="-ml-3.5 self-start"
          onClick={() => {
            setItems([...items, blank(nextKey)])
            setNextKey(nextKey + 1)
          }}
        >
          {t.receiving.addItem}
        </Button>

        {create.isError ? <InlineBanner kind="error" message={errorText(create.error)} /> : null}

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>
            {t.app.cancel}
          </Button>
          <Button type="submit" variant="primary" busy={create.isPending}>
            {create.isPending ? t.receiving.adding : t.receiving.add}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
