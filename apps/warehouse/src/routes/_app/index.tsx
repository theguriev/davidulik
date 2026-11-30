import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronRight,
  Factory,
  LogOut,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { signOut } from '@/app/session'
import { t } from '@/i18n'
import { Button } from '@/ui/button'
import { Page, PageHeader } from '@/ui/page'

export const Route = createFileRoute('/_app/')({
  component: MainMenu,
})

/// Скрін 2 — the main menu: the four sections as large tiles, and the way out.
function MainMenu() {
  return (
    <Page className="flex-1">
      <PageHeader title={t.menu.title} />
      <nav aria-label={t.menu.title} className="grid gap-4 sm:grid-cols-2">
        <Tile to="/issue/waiting" icon={<ArrowUpFromLine />}>
          {t.menu.issue}
        </Tile>
        <Tile to="/receiving" icon={<ArrowDownToLine />}>
          {t.menu.receiving}
        </Tile>
        <Tile to="/clients" icon={<Users />}>
          {t.menu.clients}
        </Tile>
        <Tile to="/factory" icon={<Factory />}>
          {t.menu.factory}
        </Tile>
      </nav>
      <Button
        variant="danger"
        icon={<LogOut className="size-[18px]" />}
        className="mt-auto -ml-3.5 self-start"
        onClick={signOut}
      >
        {t.shell.signOut}
      </Button>
    </Page>
  )
}

const Tile = ({ to, icon, children }: { to: string; icon: ReactNode; children: ReactNode }) => (
  <Link
    to={to}
    className="group flex h-36 flex-col justify-between rounded-[20px] bg-surface p-5 transition-[filter] hover:brightness-[0.98] active:brightness-95 sm:h-[184px]"
  >
    <span className="flex items-center justify-between">
      <span
        aria-hidden="true"
        className="flex size-12 items-center justify-center rounded-[14px] bg-surface-2 text-text-2 [&_svg]:size-6 [&_svg]:stroke-[1.75]"
      >
        {icon}
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-5 text-muted transition-transform group-hover:translate-x-0.5"
      />
    </span>
    <span className="text-heading font-bold text-text">{children}</span>
  </Link>
)
