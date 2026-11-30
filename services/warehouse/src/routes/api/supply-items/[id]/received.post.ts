import { eq } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { supplyItems } from '../../../../schema'
import { db } from '../../../../utils/db'
import { fail } from '../../../../utils/errors'
import { loadSupply, requireOpenSupply } from '../../../../utils/supplies'
import { idParam, parseBody, receivedSchema } from '../../../../utils/validation'

/// «Обрати → Вказати кількість»: sets how many of the line have arrived —
/// to fix a miscount or to mark a whole stack at once.
export default defineEventHandler(async (event) => {
  const id = idParam(event)
  const { received } = await parseBody(event, receivedSchema)
  const [item] = await db()
    .select({ supplyId: supplyItems.supplyId })
    .from(supplyItems)
    .where(eq(supplyItems.id, id))
  if (!item) throw fail(404, 'not_found', 'Supply line not found')
  await requireOpenSupply(item.supplyId)

  await db().update(supplyItems).set({ received }).where(eq(supplyItems.id, id))
  return loadSupply(item.supplyId)
})
