import { Link } from '@tanstack/react-router'
import { Hammer } from 'lucide-react'
import { t } from '@/i18n'
import { buttonClass } from '@/ui/button'
import { EmptyState, Page, PageHeader } from '@/ui/page'

/// A section that is on the menu but not built yet: «Прийом товару»,
/// «Взаємодія з клієнтами», «Взаємодія з фабрикою».
export const ComingSoon = ({ title }: { title: string }) => (
  <Page>
    <PageHeader title={title} />
    <EmptyState
      icon={<Hammer />}
      title={t.menu.soonTitle}
      message={t.menu.soonMessage}
      action={
        <Link
          to="/"
          className={buttonClass({ variant: 'secondary', className: '[--button:var(--surface)]' })}
        >
          {t.menu.toMenu}
        </Link>
      }
    />
  </Page>
)
