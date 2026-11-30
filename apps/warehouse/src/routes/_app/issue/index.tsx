import { createFileRoute, redirect } from '@tanstack/react-router'

/// «Видача товару» opens on the queue (Скрін 3.1).
export const Route = createFileRoute('/_app/issue/')({
  beforeLoad: () => {
    throw redirect({ to: '/issue/waiting' })
  },
})
