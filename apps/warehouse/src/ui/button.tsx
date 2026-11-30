import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Spinner } from './spinner'

/// The buttons of the design system (fitrition's club panel), sized for a
/// hand on a tablet: 44 px everywhere, 48 px for `large`.
///
/// - `primary` — the screen's ONE accent (#FFD43B with ink). Disabled is a
///   readable surface3 slab with text2, never a faded yellow. Busy keeps the
///   accent and shows a spinner NEXT TO a progress label.
/// - `secondary` — a neutral surface with a hairline: a row's action.
/// - `quiet` — text only, text2, for «Скасувати», «Назад».
/// - `danger` — quiet red text; `dangerFill` — the confirm in a destructive dialog.
///
/// `onCard`: a `secondary` button sitting on a card takes surface2, so it
/// still reads as a button there.

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger' | 'dangerFill'

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-ink hover:brightness-[0.97] active:brightness-95 disabled:bg-surface-3 disabled:text-text-2',
  secondary:
    'bg-[var(--button,var(--surface-2))] text-text shadow-[inset_0_0_0_1px_var(--surface-3)] hover:brightness-[0.97] active:brightness-95 disabled:text-muted',
  quiet: 'bg-transparent text-text-2 hover:text-text hover:tint-hover disabled:text-muted',
  danger: 'bg-transparent text-danger hover:bg-[color-mix(in_srgb,var(--danger)_10%,transparent)]',
  dangerFill: 'bg-danger text-on-danger hover:brightness-[0.96] disabled:opacity-60',
}

type Look = Readonly<{ variant?: ButtonVariant; large?: boolean; className?: string | undefined }>

/// The same look for a `<Link>` that is, to the eye, a button.
export const buttonClass = ({
  variant = 'secondary',
  large = false,
  className,
}: Look = {}): string =>
  cn(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-[12px] font-semibold whitespace-nowrap',
    'transition-[background-color,color,filter] duration-150 select-none disabled:cursor-not-allowed',
    large ? 'h-12 px-6 text-callout' : 'h-11 px-4.5 text-callout',
    variant === 'quiet' || variant === 'danger' ? 'px-3.5' : null,
    variants[variant],
    className,
  )

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> &
  Look & {
    busy?: boolean
    icon?: ReactNode
    children: ReactNode
  }

export const Button = ({
  variant = 'secondary',
  large = false,
  busy = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  onClick,
  ...rest
}: ButtonProps) => (
  <button
    type={type}
    // Busy blocks clicks without `disabled`, which would grey the label out.
    disabled={disabled && !busy}
    aria-busy={busy || undefined}
    onClick={busy ? undefined : onClick}
    className={buttonClass({ variant, large, className })}
    {...rest}
  >
    {busy ? <Spinner className="size-4" /> : icon}
    {children}
  </button>
)

/// The round icon button's look (close, menu, theme) — for a button or a link.
export const iconButtonClass = (className?: string): string =>
  cn(
    'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-2',
    'transition-colors hover:text-text hover:tint-hover disabled:opacity-40',
    className,
  )

export const IconButton = ({
  label,
  className,
  children,
  type = 'button',
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> & { label: string }) => (
  <button
    type={type}
    aria-label={label}
    title={label}
    className={iconButtonClass(className)}
    {...rest}
  >
    {children}
  </button>
)
