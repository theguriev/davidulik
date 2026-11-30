import { asc, eq, inArray } from 'drizzle-orm'
import { invoiceParts, invoices, packs, positions } from '../schema'
import { db } from './db'
import { fail } from './errors'

const iso = (date: Date | null): string | null => (date ? date.toISOString() : null)

/// The whole invoice the detail screen shows: parts → positions → packs.
/// Four flat reads stitched in memory — the photo column is never selected.
export const loadInvoice = async (invoiceId: string) => {
  const database = db()
  const [invoice] = await database.select().from(invoices).where(eq(invoices.id, invoiceId))
  if (!invoice) throw fail(404, 'not_found', 'Invoice not found')

  const parts = await database
    .select()
    .from(invoiceParts)
    .where(eq(invoiceParts.invoiceId, invoiceId))
    .orderBy(asc(invoiceParts.number))
  const partIds = parts.map((part) => part.id)

  const positionRows =
    partIds.length === 0
      ? []
      : await database
          .select()
          .from(positions)
          .where(inArray(positions.partId, partIds))
          .orderBy(asc(positions.sort), asc(positions.name))
  const positionIds = positionRows.map((position) => position.id)

  const packRows =
    positionIds.length === 0
      ? []
      : await database
          .select({
            id: packs.id,
            positionId: packs.positionId,
            number: packs.number,
            closedAt: packs.closedAt,
            closedVia: packs.closedVia,
          })
          .from(packs)
          .where(inArray(packs.positionId, positionIds))
          .orderBy(asc(packs.number))

  return {
    id: invoice.id,
    number: invoice.number,
    clientName: invoice.clientName,
    city: invoice.city,
    issuedAt: invoice.issuedAt.toISOString(),
    status: invoice.status,
    startedAt: iso(invoice.startedAt),
    finishedAt: iso(invoice.finishedAt),
    parts: parts.map((part) => ({
      id: part.id,
      number: part.number,
      finishedAt: iso(part.finishedAt),
      positions: positionRows
        .filter((position) => position.partId === part.id)
        .map((position) => ({
          id: position.id,
          name: position.name,
          quantity: position.quantity,
          newQuantity: position.newQuantity,
          packs: packRows
            .filter((pack) => pack.positionId === position.id)
            .map((pack) => ({
              id: pack.id,
              number: pack.number,
              closedAt: iso(pack.closedAt),
              closedVia: pack.closedVia,
            })),
        })),
    })),
  }
}

export type InvoiceDetail = Awaited<ReturnType<typeof loadInvoice>>

/// The invoice a pack-level action belongs to must be the one being issued.
export const requireActive = async (invoiceId: string): Promise<void> => {
  const [invoice] = await db()
    .select({ status: invoices.status })
    .from(invoices)
    .where(eq(invoices.id, invoiceId))
  if (!invoice) throw fail(404, 'not_found', 'Invoice not found')
  if (invoice.status !== 'active')
    throw fail(409, 'invoice_not_active', 'The invoice is not being issued')
}
