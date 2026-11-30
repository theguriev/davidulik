import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/app/coming-soon'
import { t } from '@/i18n'

export const Route = createFileRoute('/_app/receiving')({
  component: () => <ComingSoon title={t.menu.receiving} />,
})
