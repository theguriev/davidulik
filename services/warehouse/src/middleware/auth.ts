import { defineEventHandler, getHeader } from 'h3'
import { verifyAccessToken } from '../utils/auth'
import { fail } from '../utils/errors'

const PUBLIC = new Set(['/api/health', '/api/auth/login'])

/// Everything under /api needs a Bearer token, except sign-in and the health
/// probe. The user id lands in `event.context.userId` (see `requireUserId`).
export default defineEventHandler(async (event) => {
  const path = event.path.split('?')[0] ?? ''
  if (!path.startsWith('/api/') || PUBLIC.has(path)) return

  const header = getHeader(event, 'authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : ''
  const userId = token ? await verifyAccessToken(token) : null
  if (!userId) throw fail(401, 'unauthorized', 'Sign in first')
  event.context['userId'] = userId
})
