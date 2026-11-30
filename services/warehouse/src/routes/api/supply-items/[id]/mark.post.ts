import { eq, sql } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { supplyItems } from '../../../../schema'
import { db } from '../../../../utils/db'
import { fail } from '../../../../utils/errors'
import { loadSupply, requireOpenSupply } from '../../../../utils/supplies'
import { idParam } from '../../../../utils/validation'

/// «Відмітити 1 позицію»: one more of the line has arrived. Incremented in
/// SQL, so two quick taps count twice and never overwrite each other.
export default defineEventHandler(async (event) => {
  const id = idParam(event)
  const [item] = await db()
    .select({ supplyId: supplyItems.supplyId })
    .from(supplyItems)
    .where(eq(supplyItems.id, id))
  if (!item) throw fail(404, 'not_found', 'Supply line not found')
  await requireOpenSupply(item.supplyId)

  await db()
    .update(supplyItems)
    .set({ received: sql`${supplyItems.received} + 1` })
    .where(eq(supplyItems.id, id))
  return loadSupply(item.supplyId)
})
