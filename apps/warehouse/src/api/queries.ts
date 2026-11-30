import { queryOptions, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '.'
import type {
  Invoice,
  InvoiceCounts,
  InvoiceStatus,
  InvoiceSummary,
  PackClosed,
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
