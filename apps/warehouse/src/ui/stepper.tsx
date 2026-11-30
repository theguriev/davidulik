import { Minus, Plus } from 'lucide-react'
import { useId } from 'react'
import { t } from '@/i18n'

/// A whole number within [min, max]: − and + around a field that can also be
/// typed into. Big targets — it is used with a thumb on a tablet.
export const Stepper = ({
  label,
  hint,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  hint?: string | undefined
  value: number
  min: number
  max?: number | undefined
  onChange: (value: number) => void
}) => {
  const id = useId()
  const clamp = (n: number) => Math.min(Math.max(n, min), max ?? Number.MAX_SAFE_INTEGER)
  const step =
    'inline-flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-surface-2 text-text transition-[filter] hover:brightness-[0.97] active:brightness-95 disabled:text-muted disabled:hover:brightness-100'
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-caption font-medium text-text-2">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={t.invoice.decrease}
          className={step}
          disabled={value <= min}
          onClick={() => onChange(clamp(value - 1))}
        >
          <Minus aria-hidden="true" className="size-5" />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(event) => {
            const typed = Number.parseInt(event.target.value, 10)
            onChange(Number.isNaN(typed) ? min : clamp(typed))
          }}
          className="h-12 w-24 min-w-0 rounded-[14px] border border-transparent bg-surface-2 text-center text-body font-semibold text-text tabular outline-none focus:border-border-strong"
        />
        <button
          type="button"
          aria-label={t.invoice.increase}
          className={step}
          disabled={max !== undefined && value >= max}
          onClick={() => onChange(clamp(value + 1))}
        >
          <Plus aria-hidden="true" className="size-5" />
        </button>
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="text-footnote text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
