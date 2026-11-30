import type { InvoiceStatus } from '../schema'

/// What may happen to an invoice, and from where:
///
///   waiting ──start──▶ active ──finish──▶ done
///      ▲                  │
///      └──────cancel──────┘
///
/// Packs are closed and parts finished only while the invoice is `active`.

export type Transition = 'start' | 'cancel' | 'finish'

const FROM: Record<Transition, InvoiceStatus> = {
  start: 'waiting',
  cancel: 'active',
  finish: 'active',
}
const TO: Record<Transition, InvoiceStatus> = { start: 'active', cancel: 'waiting', finish: 'done' }

/// The status after the transition, or null when it is not allowed from here.
export const nextStatus = (status: InvoiceStatus, transition: Transition): InvoiceStatus | null =>
  FROM[transition] === status ? TO[transition] : null

type Closable = Readonly<{ closedAt: Date | null }>

/// A part may be finished once it has packs and every one of them is closed.
export const allClosed = (packs: readonly Closable[]): boolean =>
  packs.length > 0 && packs.every((pack) => pack.closedAt !== null)

/// The invoice may be finished once every one of its parts is.
export const allFinished = (parts: readonly Readonly<{ finishedAt: Date | null }>[]): boolean =>
  parts.length > 0 && parts.every((part) => part.finishedAt !== null)

/// Which pack of a position the worker meant by what they typed next to a
/// photo: its number on the position («2») or its whole barcode.
export const matchPack = <P extends Readonly<{ number: number; barcode: string }>>(
  packs: readonly P[],
  typed: string,
): P | null => {
  const value = typed.trim()
  const byBarcode = packs.find((pack) => pack.barcode === value)
  if (byBarcode) return byBarcode
  return /^\d{1,4}$/.test(value)
    ? (packs.find((pack) => pack.number === Number(value)) ?? null)
    : null
}
