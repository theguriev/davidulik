import type { Invoice, InvoicePart, Position } from '@/api/types'

/// What the invoice screen may show and offer — pure rules over the invoice
/// the service sent. The service enforces the same ones
/// (services/warehouse/src/utils/invoice-state.ts); these only decide what the
/// storekeeper sees.

/// «Усі», or one part by id.
export type PartFilter = 'all' | string

export type PackProgress = Readonly<{ closed: number; total: number }>

export const packProgress = (positions: readonly Position[]): PackProgress => {
  const packs = positions.flatMap((position) => position.packs)
  return { closed: packs.filter((pack) => pack.closedAt !== null).length, total: packs.length }
}

export const invoicePositions = (invoice: Invoice): readonly Position[] =>
  invoice.parts.flatMap((part) => part.positions)

/// When the position left the warehouse: the moment its LAST pack was closed.
/// Null while any pack is still open.
export const positionClosedAt = (position: Position): string | null => {
  const times = position.packs.map((pack) => pack.closedAt)
  if (times.length === 0 || times.some((time) => time === null)) return null
  return (times as string[]).reduce((latest, time) => (time > latest ? time : latest))
}

/// The numbers of the packs still to close — what the photo dialog hints at.
export const openPackNumbers = (position: Position): readonly number[] =>
  position.packs.filter((pack) => pack.closedAt === null).map((pack) => pack.number)

/// Every pack of every position closed: the part may be finished.
export const partReady = (part: InvoicePart): boolean => {
  const { closed, total } = packProgress(part.positions)
  return total > 0 && closed === total
}

/// A filter naming a part that is not there (a stale one) shows everything.
export const visibleParts = (invoice: Invoice, filter: PartFilter): readonly InvoicePart[] => {
  const one = invoice.parts.filter((part) => part.id === filter)
  return one.length > 0 ? one : invoice.parts
}

/// The one button at the bottom of an invoice being issued:
///
///   finishInvoice  every part is finished → «Завершити видачу»
///   finishParts    parts in view are ready → «Завершити накладну»
///   wait           nothing to finish yet; `remaining` open packs in view
///                  (0 when the view is done and other parts are not)
///   none           the invoice is not being issued
export type FooterAction =
  | Readonly<{ kind: 'finishInvoice' }>
  | Readonly<{ kind: 'finishParts'; partIds: readonly string[] }>
  | Readonly<{ kind: 'wait'; remaining: number }>
  | Readonly<{ kind: 'none' }>

export const footerAction = (invoice: Invoice, filter: PartFilter): FooterAction => {
  if (invoice.status !== 'active') return { kind: 'none' }
  if (invoice.parts.length > 0 && invoice.parts.every((part) => part.finishedAt !== null)) {
    return { kind: 'finishInvoice' }
  }

  const unfinished = visibleParts(invoice, filter).filter((part) => part.finishedAt === null)
  const ready = unfinished.filter(partReady)
  if (ready.length > 0) return { kind: 'finishParts', partIds: ready.map((part) => part.id) }

  const { closed, total } = packProgress(unfinished.flatMap((part) => part.positions))
  return { kind: 'wait', remaining: total - closed }
}
