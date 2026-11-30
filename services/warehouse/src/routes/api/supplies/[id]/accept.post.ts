import { and, eq, isNull } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { supplies } from '../../../../schema'
import { db } from '../../../../utils/db'
import { fail } from '../../../../utils/errors'
import { loadSupply } from '../../../../utils/supplies'
import { idParam } from '../../../../utils/validation'

/// «Завершити прийом»: the check is over, the supply is «Прийнята». Lines
/// that came short stay as they are — the app asks before doing it.
export default defineEventHandler(async (event) => {
  const id = idParam(event)
  const [accepted] = await db()
    .update(supplies)
    .set({ acceptedAt: new Date() })
    .where(and(eq(supplies.id, id), isNull(supplies.acceptedAt)))
    .returning({ id: supplies.id })
  if (!accepted) {
    await loadSupply(id)
    throw fail(409, 'supply_accepted', 'The supply is already accepted')
  }
  return loadSupply(id)
})
