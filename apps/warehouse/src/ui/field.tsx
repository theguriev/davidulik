import { CircleAlert, Eye, EyeOff } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { t } from '@/i18n'
import { cn } from '@/lib/cn'

/// A labelled text field: a sentence-case name above a well, no outline at
/// rest, a neutral hairline on focus (never the accent), a red one and a
/// footnote on error, a quiet hint under it otherwise.
///
/// The well's colour comes from `--well`: surface2 inside cards and dialogs
/// (the default), surface on the page itself (sign-in sets it).

export type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'size'> & {
  label: string
  hint?: string | undefined
  /// `true` paints the well red without a message of its own — for a refusal
  /// that belongs to several fields at once (sign-in).
  error?: string | boolean | undefined
  /// Something glued to the right of the input inside the well.
  trailing?: ReactNode
}

export const Field = ({ label, hint, error, trailing, className, ...input }: FieldProps) => {
  const id = useId()
  const message = typeof error === 'string' ? error : null
  const describedBy = message ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-caption font-medium text-text-2">
        {label}
      </label>
      <div
        className={cn(
          'flex min-h-12 items-center rounded-[14px] border bg-[var(--well,var(--surface-2))] transition-colors',
          error ? 'border-danger' : 'border-transparent focus-within:border-border-strong',
        )}
      >
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-12 min-w-0 flex-1 bg-transparent px-4 text-callout text-text outline-none',
            'placeholder:text-muted disabled:text-muted',
            trailing ? 'pr-1' : null,
          )}
          {...input}
        />
        {trailing}
      </div>
      {message ? (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-footnote text-danger">
          <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
          {message}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-footnote text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/// A password field with a show/hide eye inside the well.
export const PasswordField = (props: Omit<FieldProps, 'type' | 'trailing'>) => {
  const [shown, setShown] = useState(false)
  const label = shown ? t.signIn.hidePassword : t.signIn.showPassword
  return (
    <Field
      {...props}
      type={shown ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
          className="mr-0.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-text"
        >
          {shown ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      }
    />
  )
}
