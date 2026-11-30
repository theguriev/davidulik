import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { errorText } from '@/domain/errors'
import { t } from '@/i18n'
import { InlineBanner } from '@/ui/inline-banner'
import { LoadingBlock } from '@/ui/spinner'

/// The three ways a list is not a list yet — loading, failed, empty — said the
/// same way on every tab; `children` renders only when there are rows.
export const ListState = <T,>({
  query,
  emptyMessage,
  children,
}: {
  query: UseQueryResult<readonly T[]>
  emptyMessage: string
  children: (rows: readonly T[]) => ReactNode
}) => {
  if (query.isPending) return <LoadingBlock label={t.app.loading} />
  if (query.isError) {
    return (
      <InlineBanner
        kind="error"
        message={errorText(query.error)}
        action={{ label: t.app.retry, onClick: () => void query.refetch() }}
      />
    )
  }
  if (query.data.length === 0) return <InlineBanner kind="empty" message={emptyMessage} />
  return <>{children(query.data)}</>
}
