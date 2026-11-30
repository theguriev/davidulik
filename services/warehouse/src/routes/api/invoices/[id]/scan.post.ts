import { and, eq, isNull } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { invoiceParts, packs, positions } from '../../../../schema'
import { requireUserId } from '../../../../utils/auth'
import { db } from '../../../../utils/db'
import { fail } from '../../../../utils/errors'
import { loadInvoice, requireActive } from '../../../../utils/invoices'
import { idParam, parseBody, scanSchema } from '../../../../utils/validation'

/// «Відсканувати»: the barcode is looked up in the base and its pack is
/// closed — whichever position of THIS invoice it belongs to. The worker
/// never picks the pack by hand.
export default defineEventHandler(async (event) => {
  const invoiceId = idParam(event)
  const { barcode } = await parseBody(event, scanSchema)
  await requireActive(invoiceId)

  const [found] = await db()
    .select({
      packId: packs.id,
      packNumber: packs.number,
      positionName: positions.name,
      invoiceId: invoiceParts.invoiceId,
    })
    .from(packs)
    .innerJoin(positions, eq(positions.id, packs.positionId))
    .innerJoin(invoiceParts, eq(invoiceParts.id, positions.partId))
    .where(eq(packs.barcode, barcode))

  if (!found) throw fail(404, 'barcode_unknown', 'The barcode is not in the base')
  if (found.invoiceId !== invoiceId) {
    throw fail(409, 'barcode_other_invoice', 'The pack belongs to another invoice')
  }

  // `closed_at is null` in the WHERE: a double scan closes the pack once.
  const [closed] = await db()
    .update(packs)
    .set({ closedAt: new Date(), closedBy: requireUserId(event), closedVia: 'scan' })
    .where(and(eq(packs.id, found.packId), isNull(packs.closedAt)))
    .returning({ id: packs.id })
  if (!closed) {
    throw fail(409, 'pack_already_closed', 'The pack is already closed', {
      positionName: found.positionName,
      packNumber: found.packNumber,
    })
  }

  return {
    closed: { positionName: found.positionName, packNumber: found.packNumber },
    invoice: await loadInvoice(invoiceId),
  }
})
