import { and, eq, isNull } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { invoiceParts, packs, positions } from '../../../../schema'
import { db } from '../../../../utils/db'
import { fail } from '../../../../utils/errors'
import { allClosed } from '../../../../utils/invoice-state'
import { loadInvoice, requireActive } from '../../../../utils/invoices'
import { idParam } from '../../../../utils/validation'

/// «Завершити накладну»: one part of the invoice is done once every pack of
/// every one of its positions is closed.
export default defineEventHandler(async (event) => {
  const partId = idParam(event)

  const [part] = await db().select().from(invoiceParts).where(eq(invoiceParts.id, partId))
  if (!part) throw fail(404, 'not_found', 'Part not found')
  await requireActive(part.invoiceId)
  if (part.finishedAt) throw fail(409, 'part_already_finished', 'The part is already finished')

  const partPacks = await db()
    .select({ closedAt: packs.closedAt })
    .from(packs)
    .innerJoin(positions, eq(positions.id, packs.positionId))
    .where(eq(positions.partId, partId))
  if (!allClosed(partPacks))
    throw fail(409, 'part_not_ready', 'Not every pack of the part is closed')

  await db()
    .update(invoiceParts)
    .set({ finishedAt: new Date() })
    .where(and(eq(invoiceParts.id, partId), isNull(invoiceParts.finishedAt)))

  return loadInvoice(part.invoiceId)
})
