import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, Outlet, redirect, useRouterState } from '@tanstack/react-router'
import { Menu } from 'lucide-react'
import { api } from '@/api'
import { meQuery } from '@/api/queries'
import { Brand } from '@/app/brand'
import { ThemeToggle } from '@/app/theme-toggle'
import { t } from '@/i18n'
import { iconButtonClass } from '@/ui/button'

export const Route = createFileRoute('/_app')({
  beforeLoad: () => {
    if (!api.hasSession()) throw redirect({ to: '/sign-in' })
  },
  component: AppShell,
})

/// The signed-in frame: one top bar and the page under it. The menu button
/// leads to «Головне меню» (Скрін 2) — the app's only navigation — and is
/// hidden on the menu itself. Whose shift it is sits quietly on the right.
function AppShell() {
  const me = useQuery(meQuery())
  const onMenu = useRouterState({ select: (state) => state.location.pathname === '/' })

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 bg-bg/90 px-3 backdrop-blur-md sm:px-5">
        {onMenu ? null : (
          <Link
            to="/"
            aria-label={t.shell.openMenu}
            title={t.shell.menu}
            className={iconButtonClass()}
          >
            <Menu className="size-[22px]" />
          </Link>
        )}
        <Link to="/" className={onMenu ? 'rounded-[8px] px-2' : 'rounded-[8px]'}>
          <Brand />
        </Link>
        <div className="ml-auto flex min-w-0 items-center gap-1">
          {me.data ? (
            <span className="truncate text-caption text-text-2">{me.data.name}</span>
          ) : null}
          <ThemeToggle />
        </div>
      </header>
      <main className="flex min-w-0 flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  )
}
