import type { H3Event } from 'h3'
import { jwtVerify, SignJWT } from 'jose'
import { fail } from './errors'

/// One working shift. There is no refresh token: a storekeeper signs in at the
/// start of the day, and an expired token just brings the sign-in screen back.
const ACCESS_TOKEN_TTL = '12h'

const secret = (): Uint8Array => {
  const value = process.env['WAREHOUSE_JWT_SECRET']
  if (!value) throw new Error('WAREHOUSE_JWT_SECRET is required')
  return new TextEncoder().encode(value)
}

export const signAccessToken = (userId: string): Promise<string> =>
  new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(secret())

export const verifyAccessToken = async (token: string): Promise<string | null> => {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] })
    return typeof payload.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}

/// Set by middleware/auth.ts for everything under /api except sign-in.
export const requireUserId = (event: H3Event): string => {
  const userId: unknown = event.context['userId']
  if (typeof userId !== 'string') throw fail(401, 'unauthorized', 'Sign in first')
  return userId
}
