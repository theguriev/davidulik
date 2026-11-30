import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { users } from '../../../schema'
import { signAccessToken } from '../../../utils/auth'
import { db } from '../../../utils/db'
import { fail } from '../../../utils/errors'
import { loginSchema, parseBody } from '../../../utils/validation'

/// Compared against when the login is unknown, so «no such user» and «wrong
/// password» take the same time and give the same answer.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10)

export default defineEventHandler(async (event) => {
  const { login, password } = await parseBody(event, loginSchema)

  const [user] = await db().select().from(users).where(eq(users.login, login.toLowerCase()))
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !valid) throw fail(401, 'invalid_credentials', 'Invalid login or password')

  return {
    accessToken: await signAccessToken(user.id),
    user: { id: user.id, login: user.login, name: user.name },
  }
})
