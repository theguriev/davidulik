import { eq } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { users } from '../../../schema'
import { requireUserId } from '../../../utils/auth'
import { db } from '../../../utils/db'
import { fail } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  const [user] = await db()
    .select({ id: users.id, login: users.login, name: users.name })
    .from(users)
    .where(eq(users.id, requireUserId(event)))
  // A token of someone who has since been removed.
  if (!user) throw fail(401, 'unauthorized', 'Sign in first')
  return user
})
