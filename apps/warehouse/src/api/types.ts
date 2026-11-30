/// What the warehouse service sends (services/warehouse/src/routes/api/**).
/// Dates are ISO strings; null means «has not happened yet».

export type User = Readonly<{ id: string; login: string; name: string }>

export type LoginResponse = Readonly<{ accessToken: string; user: User }>

export type InvoiceStatus = 'waiting' | 'active' | 'done'

export type InvoiceCounts = Readonly<Record<InvoiceStatus, number>>

/// A row of a list: GET /api/invoices?state=…
export type InvoiceSummary = Readonly<{
  id: string
  number: number
  clientName: string
  city: string
  issuedAt: string
  status: InvoiceStatus
  startedAt: string | null
  finishedAt: string | null
  packsTotal: number
  packsClosed: number
}>

export type Pack = Readonly<{
  id: string
  /// The pack's number within its position: 1…N.
  number: number
  closedAt: string | null
  closedVia: 'scan' | 'photo' | null
}>

export type Position = Readonly<{
  id: string
  name: string
  quantity: number
  packs: readonly Pack[]
}>

export type InvoicePart = Readonly<{
  id: string
  number: number
  finishedAt: string | null
  positions: readonly Position[]
}>

/// GET /api/invoices/:id
export type Invoice = Readonly<{
  id: string
  number: number
  clientName: string
  city: string
  issuedAt: string
  status: InvoiceStatus
  startedAt: string | null
  finishedAt: string | null
  parts: readonly InvoicePart[]
}>

/// The answer to closing a pack (scan or photo): which one it was, and the
/// invoice as it is now.
export type PackClosed = Readonly<{
  closed: Readonly<{ positionName: string; packNumber: number }>
  invoice: Invoice
}>
