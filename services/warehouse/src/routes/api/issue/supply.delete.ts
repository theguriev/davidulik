import { isNotNull } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { supplies } from '../../../schema'
import { db } from '../../../utils/db'

/// «Відв'язати постачання»: nothing is linked any more. What positions have
/// already taken from it stays recorded.
export default defineEventHandler(async () => {
  await db().update(supplies).set({ linkedAt: null }).where(isNotNull(supplies.linkedAt))
  return { supply: null }
})
