import { eq } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { invoiceParts, positions } from '../../../../schema'
import { db } from '../../../../utils/db'
import { fail } from '../../../../utils/errors'
import { loadInvoice, requireActive } from '../../../../utils/invoices'
import { linkedSupply } from '../../../../utils/supplies'
import { idParam, newQuantitySchema, parseBody } from '../../../../utils/validation'

/// «Позиція з нового» (the whole quantity) or the quantity cell (a part of
/// it): how many of the position leave straight from the linked supply. The
/// rest came off the shelf. 0 puts it all back on the shelf.
export default defineEventHandler(async (event) => {
  const positionId = idParam(event)
  const { newQuantity } = await parseBody(event, newQuantitySchema)

  const [position] = await db()
    .select({ quantity: positions.quantity, invoiceId: invoiceParts.invoiceId })
    .from(positions)
    .innerJoin(invoiceParts, eq(invoiceParts.id, positions.partId))
    .where(eq(positions.id, positionId))
  if (!position) throw fail(404, 'not_found', 'Position not found')
  await requireActive(position.invoiceId)
  if (newQuantity > position.quantity) {
    throw fail(409, 'quantity_too_large', 'More new than the position has', {
      quantity: position.quantity,
    })
  }

  let supplyId: string | null = null
  if (newQuantity > 0) {
    const supply = await linkedSupply()
    if (!supply) throw fail(409, 'no_linked_supply', 'No supply is linked to the issue')
    supplyId = supply.id
  }

  await db().update(positions).set({ newQuantity, supplyId }).where(eq(positions.id, positionId))
  return loadInvoice(position.invoiceId)
})
