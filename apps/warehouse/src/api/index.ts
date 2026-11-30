import { createApiClient } from './client'

/// Same origin by default: `/api` is proxied to the warehouse service (see
/// vite.config.ts). `VITE_API_URL` points the app at a service elsewhere.
export const API_URL: string = import.meta.env['VITE_API_URL'] ?? window.location.origin

const safeStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = {
  getItem: (key) => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      // Private mode or blocked storage: the session lasts this tab only.
    }
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key)
    } catch {
      // nothing to remove
    }
  },
}

/// A full page load, not a router navigation: it also throws away every
/// cached query — none of it belongs to whoever signs in next.
const goToSignIn = (): void => {
  if (window.location.pathname.startsWith('/sign-in')) return
  window.location.assign('/sign-in')
}

export const api = createApiClient({
  baseUrl: API_URL,
  fetch: (...args) => fetch(...args),
  storage: safeStorage,
  onSessionEnded: goToSignIn,
})
