import { defineEventHandler } from 'h3'
import { supplies, supplyItems } from '../../../schema'
import { requireUserId } from '../../../utils/auth'
import { db } from '../../../utils/db'
import { loadSupply } from '../../../utils/supplies'
import { parseBody, supplySchema } from '../../../utils/validation'

/// POST /api/supplies — «Додати постачання»: the day it arrives and its lines.
export default defineEventHandler(async (event) => {
  const userId = requireUserId(event)
  const { arrivesOn, items } = await parseBody(event, supplySchema)

  const supplyId = await db().transaction(async (tx) => {
    const [supply] = await tx
      .insert(supplies)
      .values({ arrivesOn, createdBy: userId })
      .returning({ id: supplies.id })
    if (!supply) throw new Error('supply was not created')
    await tx
      .insert(supplyItems)
      .values(items.map((item, sort) => ({ ...item, supplyId: supply.id, sort })))
    return supply.id
  })

  return loadSupply(supplyId)
})
