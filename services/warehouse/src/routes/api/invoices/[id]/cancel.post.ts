import { and, eq, sql } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { invoiceParts, invoices, packs, positions } from '../../../../schema'
import { db } from '../../../../utils/db'
import { fail } from '../../../../utils/errors'
import { loadInvoice } from '../../../../utils/invoices'
import { idParam } from '../../../../utils/validation'

/// «Скасувати видачу»: active → waiting, and the work done so far is undone —
/// every pack is open again, every part unfinished, nothing taken from the new
/// supply. The goods go back on the
/// shelf, so the next issue starts from zero.
export default defineEventHandler(async (event) => {
  const id = idParam(event)

  const cancelled = await db().transaction(async (tx) => {
    const [row] = await tx
      .update(invoices)
      .set({ status: 'waiting', startedAt: null, startedBy: null })
      .where(and(eq(invoices.id, id), eq(invoices.status, 'active')))
      .returning({ id: invoices.id })
    if (!row) return false

    await tx.update(invoiceParts).set({ finishedAt: null }).where(eq(invoiceParts.invoiceId, id))
    await tx
      .update(positions)
      .set({ newQuantity: 0, supplyId: null })
      .where(
        sql`${positions.partId} in (select ip.id from invoice_parts ip where ip.invoice_id = ${id})`,
      )
    await tx
      .update(packs)
      .set({ closedAt: null, closedBy: null, closedVia: null, photo: null })
      .where(
        sql`${packs.positionId} in (
          select po.id from positions po
          join invoice_parts ip on ip.id = po.part_id
          where ip.invoice_id = ${id}
        )`,
      )
    return true
  })

  if (!cancelled) {
    await loadInvoice(id)
    throw fail(409, 'invoice_not_active', 'The invoice is not being issued')
  }
  return loadInvoice(id)
})
