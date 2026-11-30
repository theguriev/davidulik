import { eq, isNotNull } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { supplies } from '../../../schema'
import { db } from '../../../utils/db'
import { fail } from '../../../utils/errors'
import { linkedSupply } from '../../../utils/supplies'
import { linkSupplySchema, parseBody } from '../../../utils/validation'

/// «Прив'язати постачання»: this supply becomes the one «Позиція з нового»
/// takes from. Only one is linked at a time — linking another replaces it.
export default defineEventHandler(async (event) => {
  const { supplyId } = await parseBody(event, linkSupplySchema)
  const linked = await db().transaction(async (tx) => {
    await tx.update(supplies).set({ linkedAt: null }).where(isNotNull(supplies.linkedAt))
    const [row] = await tx
      .update(supplies)
      .set({ linkedAt: new Date() })
      .where(eq(supplies.id, supplyId))
      .returning({ id: supplies.id })
    return row !== undefined
  })
  if (!linked) throw fail(404, 'not_found', 'Supply not found')
  return { supply: await linkedSupply() }
})
