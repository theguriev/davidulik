import { api } from '@/api'

/// Signing out: drop the token and reload into /sign-in, so no cached query
/// survives for whoever picks the tablet up next. The token is stateless —
/// there is nothing to revoke on the service.
export const signOut = (): void => {
  api.clearToken()
  window.location.assign('/sign-in')
}
