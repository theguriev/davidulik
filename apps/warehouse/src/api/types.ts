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
  /// How many of `quantity` leave straight from the linked supply (0…quantity);
  /// the rest came off the shelf.
  newQuantity: number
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

/// «Очікується» · «Приймається» · «Прийнята»
export type SupplyStatus = 'expected' | 'receiving' | 'accepted'

/// A row of «Прийом товару»: GET /api/supplies
export type SupplySummary = Readonly<{
  id: string
  /// «2026-11-24», a day without a time.
  arrivesOn: string
  status: SupplyStatus
  acceptedAt: string | null
  /// Linked to the issue: «Позиція з нового» takes from it.
  linked: boolean
  expected: number
  /// Marked, up to what each line expected.
  received: number
  /// Marked beyond what each line expected.
  surplus: number
}>

export type SupplyItem = Readonly<{
  id: string
  name: string
  color: string | null
  number: string | null
  /// How many the supply should bring.
  quantity: number
  /// How many have been marked as arrived; may exceed `quantity`.
  received: number
  /// How many have already left through «Позиція з нового».
  issuedFromNew: number
}>

/// GET /api/supplies/:id
export type Supply = Readonly<{
  id: string
  arrivesOn: string
  status: SupplyStatus
  acceptedAt: string | null
  linked: boolean
  items: readonly SupplyItem[]
}>

/// GET /api/issue/supply — the supply linked to the issue.
export type LinkedSupply = Readonly<{ id: string; arrivesOn: string }> | null

export type NewSupplyItem = Readonly<{
  name: string
  color: string | null
  number: string | null
  quantity: number
}>
