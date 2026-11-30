import { queryOptions, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '.'
import type {
  Invoice,
  InvoiceCounts,
  InvoiceStatus,
  InvoiceSummary,
  LinkedSupply,
  NewSupplyItem,
  PackClosed,
  Supply,
  SupplySummary,
  User,
} from './types'

/// Every request the app makes, one place.

export const keys = {
  me: ['auth', 'me'] as const,
  invoices: ['invoices'] as const,
  counts: ['invoices', 'counts'] as const,
  lists: ['invoices', 'list'] as const,
  list: (state: InvoiceStatus) => ['invoices', 'list', state] as const,
  invoice: (id: string) => ['invoices', 'detail', id] as const,
  supplies: ['supplies'] as const,
  supplyList: ['supplies', 'list'] as const,
  supply: (id: string) => ['supplies', 'detail', id] as const,
  linkedSupply: ['supplies', 'linked'] as const,
}

export const meQuery = () =>
  queryOptions({ queryKey: keys.me, queryFn: () => api.request<User>('/api/auth/me') })

export const countsQuery = () =>
  queryOptions({
    queryKey: keys.counts,
    queryFn: () => api.request<InvoiceCounts>('/api/invoices/counts'),
  })

export const invoicesQuery = (state: InvoiceStatus) =>
  queryOptions({
    queryKey: keys.list(state),
    queryFn: async () =>
      (await api.request<{ invoices: InvoiceSummary[] }>('/api/invoices', { query: { state } }))
        .invoices,
  })

export const invoiceQuery = (id: string) =>
  queryOptions({
    queryKey: keys.invoice(id),
    queryFn: () => api.request<Invoice>(`/api/invoices/${id}`),
  })

/// Every write answers with the invoice as it is now: put it in the cache at
/// once, and let the tabs (rows, counts, progress) refetch behind it.
const applyInvoice = (queryClient: QueryClient, invoice: Invoice): void => {
  queryClient.setQueryData(keys.invoice(invoice.id), invoice)
  void queryClient.invalidateQueries({ queryKey: keys.counts })
  void queryClient.invalidateQueries({ queryKey: keys.lists })
}

const post = <T>(path: string, body: unknown = {}): Promise<T> =>
  api.request<T>(path, { method: 'POST', body })

type Transition = 'start' | 'cancel' | 'finish'

/// «Почати видачу», «Скасувати видачу», «Завершити видачу».
export const useInvoiceTransition = (transition: Transition) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (invoiceId: string) => post<Invoice>(`/api/invoices/${invoiceId}/${transition}`),
    onSuccess: (invoice) => applyInvoice(queryClient, invoice),
  })
}

/// «Завершити накладну» — one part, or every ready part of the view, in order.
export const useFinishParts = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (partIds: readonly string[]) => {
      let invoice: Invoice | null = null
      for (const partId of partIds) invoice = await post<Invoice>(`/api/parts/${partId}/finish`)
      return invoice
    },
    onSuccess: (invoice) => {
      if (invoice) applyInvoice(queryClient, invoice)
    },
    // Some parts may have been finished before the one that failed.
    onError: () => void queryClient.invalidateQueries({ queryKey: keys.invoices }),
  })
}

export const useScanPack = (invoiceId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (barcode: string) =>
      post<PackClosed>(`/api/invoices/${invoiceId}/scan`, { barcode }),
    onSuccess: ({ invoice }) => applyInvoice(queryClient, invoice),
  })
}

export const usePhotoPack = (positionId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Readonly<{ packNumber: string; photo: string }>) =>
      post<PackClosed>(`/api/positions/${positionId}/photo`, input),
    onSuccess: ({ invoice }) => applyInvoice(queryClient, invoice),
  })
}

/// «Позиція з нового» / the quantity cell: how many of the position are new.
export const useSetNewQuantity = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      positionId,
      newQuantity,
    }: Readonly<{ positionId: string; newQuantity: number }>) =>
      post<Invoice>(`/api/positions/${positionId}/new`, { newQuantity }),
    onSuccess: (invoice) => {
      applyInvoice(queryClient, invoice)
      // The supply's «видано з нового» moved too.
      void queryClient.invalidateQueries({ queryKey: keys.supplies })
    },
  })
}

// ── Прийом товару ──────────────────────────────────────────────────────────

export const suppliesQuery = () =>
  queryOptions({
    queryKey: keys.supplyList,
    queryFn: async () =>
      (await api.request<{ supplies: SupplySummary[] }>('/api/supplies')).supplies,
  })

export const supplyQuery = (id: string) =>
  queryOptions({
    queryKey: keys.supply(id),
    queryFn: () => api.request<Supply>(`/api/supplies/${id}`),
  })

export const linkedSupplyQuery = () =>
  queryOptions({
    queryKey: keys.linkedSupply,
    queryFn: async () => (await api.request<{ supply: LinkedSupply }>('/api/issue/supply')).supply,
  })

const applySupply = (queryClient: QueryClient, supply: Supply): void => {
  queryClient.setQueryData(keys.supply(supply.id), supply)
  void queryClient.invalidateQueries({ queryKey: keys.supplyList })
}

/// «Додати постачання».
export const useCreateSupply = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Readonly<{ arrivesOn: string; items: readonly NewSupplyItem[] }>) =>
      post<Supply>('/api/supplies', input),
    onSuccess: (supply) => applySupply(queryClient, supply),
  })
}

/// «Відмітити 1 позицію».
export const useMarkSupplyItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (itemId: string) => post<Supply>(`/api/supply-items/${itemId}/mark`),
    onSuccess: (supply) => applySupply(queryClient, supply),
  })
}

/// «Обрати → Вказати кількість» / «Зняти 1 відмітку».
export const useSetReceived = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, received }: Readonly<{ itemId: string; received: number }>) =>
      post<Supply>(`/api/supply-items/${itemId}/received`, { received }),
    onSuccess: (supply) => applySupply(queryClient, supply),
  })
}

/// «Завершити прийом».
export const useAcceptSupply = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (supplyId: string) => post<Supply>(`/api/supplies/${supplyId}/accept`),
    onSuccess: (supply) => applySupply(queryClient, supply),
  })
}

/// «Прив'язати постачання» (an id) / «Відв'язати постачання» (null).
export const useLinkSupply = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (supplyId: string | null) =>
      (supplyId
        ? await post<{ supply: LinkedSupply }>('/api/issue/supply', { supplyId })
        : await api.request<{ supply: LinkedSupply }>('/api/issue/supply', { method: 'DELETE' })
      ).supply,
    onSuccess: (supply) => {
      queryClient.setQueryData(keys.linkedSupply, supply)
      void queryClient.invalidateQueries({ queryKey: keys.supplies })
    },
  })
}
