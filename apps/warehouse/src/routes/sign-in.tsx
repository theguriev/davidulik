import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { CircleAlert } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '@/api'
import { keys } from '@/api/queries'
import type { LoginResponse } from '@/api/types'
import { Brand } from '@/app/brand'
import { ThemeToggle } from '@/app/theme-toggle'
import { errorText } from '@/domain/errors'
import { t } from '@/i18n'
import { Button } from '@/ui/button'
import { Field, PasswordField } from '@/ui/field'

export const Route = createFileRoute('/sign-in')({
  beforeLoad: () => {
    if (api.hasSession()) throw redirect({ to: '/' })
  },
  component: SignIn,
})

/// Скрін 1. A title and one quiet line, two fields and the one amber button.
/// While the service checks, the button is busy and blocked; a refusal paints
/// both fields red and says why right under them.
function SignIn() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'login' | 'password', string>>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const errors = {
      ...(login.trim() === '' ? { login: t.signIn.emptyLogin } : {}),
      ...(password === '' ? { password: t.signIn.emptyPassword } : {}),
    }
    setFieldErrors(errors)
    setServerError(null)
    if (Object.keys(errors).length > 0) return

    setBusy(true)
    try {
      const res = await api.request<LoginResponse>('/api/auth/login', {
        body: { login: login.trim(), password },
        skipAuth: true,
      })
      api.setToken(res.accessToken)
      queryClient.clear()
      queryClient.setQueryData(keys.me, res.user)
      await navigate({ to: '/' })
    } catch (error) {
      setServerError(errorText(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg [--well:var(--surface)]">
      <header className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <Brand />
        <ThemeToggle />
      </header>
      <main className="mx-auto flex w-full max-w-[424px] flex-1 flex-col gap-7 px-4 pt-[12vh] pb-12">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-title font-bold tracking-[-0.015em] text-text">{t.signIn.title}</h1>
          <p className="text-callout text-text-2">{t.signIn.subtitle}</p>
        </div>
        <form onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4" noValidate>
          <Field
            label={t.signIn.login}
            value={login}
            onChange={(event) => setLogin(event.target.value)}
            error={fieldErrors.login ?? (serverError ? true : undefined)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
          />
          <PasswordField
            label={t.signIn.password}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={fieldErrors.password ?? (serverError ? true : undefined)}
            autoComplete="current-password"
          />
          {serverError ? (
            <p role="alert" className="flex items-center gap-2 text-caption text-danger">
              <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
              {serverError}
            </p>
          ) : null}
          <Button type="submit" variant="primary" large busy={busy} className="mt-2 w-full">
            {busy ? t.signIn.submitting : t.signIn.submit}
          </Button>
        </form>
      </main>
    </div>
  )
}
