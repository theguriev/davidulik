import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/app/coming-soon'
import { t } from '@/i18n'

export const Route = createFileRoute('/_app/clients')({
  component: () => <ComingSoon title={t.menu.clients} />,
})
