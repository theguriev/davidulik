import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/// A choice between a few options that is not the primary action. The
/// selected segment is surface3, NEVER the accent. A radio group for assistive
/// tech; arrow keys move the choice.

export type SegmentOption<V extends string> = Readonly<{
  value: V
  label: string
  /// Read aloud instead of the label («Накладна 3, видана»).
  ariaLabel?: string
  /// A state mark after the label: a dot, a check.
  mark?: ReactNode
}>

export const Segmented = <V extends string>({
  value,
  options,
  onChange,
  labelledBy,
  className,
}: {
  value: V
  options: readonly SegmentOption<V>[]
  onChange: (value: V) => void
  labelledBy: string
  className?: string
}) => {
  const step = (dir: 1 | -1) => {
    const at = options.findIndex((option) => option.value === value)
    const next = options[(at + dir + options.length) % options.length]
    if (next) onChange(next.value)
  }
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          event.preventDefault()
          step(1)
        }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          event.preventDefault()
          step(-1)
        }
      }}
      className={cn(
        'inline-flex max-w-full gap-[3px] overflow-x-auto rounded-[14px] bg-surface p-[3px]',
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            tabIndex={selected ? 0 : -1}
            onClick={() => (selected ? undefined : onChange(option.value))}
            className={cn(
              'inline-flex h-11 min-w-[72px] shrink-0 items-center justify-center gap-1.5 rounded-[11px] px-4 text-callout whitespace-nowrap tabular transition-colors',
              selected
                ? 'bg-surface-3 font-semibold text-text'
                : 'font-medium text-text-2 hover:text-text',
            )}
          >
            {option.label}
            {option.mark}
          </button>
        )
      })}
    </div>
  )
}
