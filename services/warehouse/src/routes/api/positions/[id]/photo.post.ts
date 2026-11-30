import { and, eq, isNull } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { invoiceParts, packs, positions } from '../../../../schema'
import { requireUserId } from '../../../../utils/auth'
import { db } from '../../../../utils/db'
import { fail } from '../../../../utils/errors'
import { matchPack } from '../../../../utils/invoice-state'
import { loadInvoice, requireActive } from '../../../../utils/invoices'
import { idParam, parseBody, photoSchema } from '../../../../utils/validation'

/// «Зробити фото»: a pack whose barcode cannot be read is closed with a photo
/// and the number the worker typed — the pack's number on this position, or
/// its whole barcode.
export default defineEventHandler(async (event) => {
  const positionId = idParam(event)
  const { packNumber, photo } = await parseBody(event, photoSchema)

  const [position] = await db()
    .select({ name: positions.name, invoiceId: invoiceParts.invoiceId })
    .from(positions)
    .innerJoin(invoiceParts, eq(invoiceParts.id, positions.partId))
    .where(eq(positions.id, positionId))
  if (!position) throw fail(404, 'not_found', 'Position not found')
  await requireActive(position.invoiceId)

  const candidates = await db()
    .select({ id: packs.id, number: packs.number, barcode: packs.barcode })
    .from(packs)
    .where(eq(packs.positionId, positionId))
  const pack = matchPack(candidates, packNumber)
  if (!pack) throw fail(404, 'pack_unknown', 'No such pack on this position')

  const [closed] = await db()
    .update(packs)
    .set({ closedAt: new Date(), closedBy: requireUserId(event), closedVia: 'photo', photo })
    .where(and(eq(packs.id, pack.id), isNull(packs.closedAt)))
    .returning({ id: packs.id })
  if (!closed) {
    throw fail(409, 'pack_already_closed', 'The pack is already closed', {
      positionName: position.name,
      packNumber: pack.number,
    })
  }

  return {
    closed: { positionName: position.name, packNumber: pack.number },
    invoice: await loadInvoice(position.invoiceId),
  }
})
