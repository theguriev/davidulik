import { destr } from 'destr'

/// The warehouse service's client: a Bearer token from storage, and a hard
/// sign-out the moment the service stops accepting it.
///
/// There is no refresh dance (unlike fitrition's gateway client this is
/// modelled on): the token lasts a working shift, and an expired one simply
/// brings the sign-in screen back. Built as a factory so the unit tests can
/// drive it with a fake fetch and an in-memory storage.

export class ApiError extends Error {
  readonly status: number
  /// `data.code` from the service — the only key worth branching on.
  readonly code: string | null
  /// The rest of `data` (e.g. `positionName` on pack_already_closed).
  readonly data: Readonly<Record<string, unknown>>

  constructor(
    status: number,
    message: string,
    code: string | null = null,
    data: Readonly<Record<string, unknown>> = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.data = data
  }
}

/// A request that never reached a server (offline, DNS, the service is down).
export class NetworkError extends Error {
  constructor() {
    super('network')
    this.name = 'NetworkError'
  }
}

export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export type Query = Readonly<Record<string, string | number | boolean | null | undefined>>

export type ApiInit = Readonly<{
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Query
  /// No Authorization header, and a 401 is an answer rather than the end of
  /// the session (sign-in).
  skipAuth?: boolean
}>

export const ACCESS_TOKEN_KEY = 'sklad.accessToken'

type ClientDeps = Readonly<{
  baseUrl: string
  fetch: typeof fetch
  storage: KeyValueStorage
  /// Called once the service refuses the stored token.
  onSessionEnded: () => void
}>

const readBody = async (res: Response): Promise<unknown> => {
  const raw = await res.text()
  return raw.length === 0 ? null : destr(raw)
}

const toApiError = async (res: Response): Promise<ApiError> => {
  const body = await readBody(res)
  const parsed =
    typeof body === 'object' && body !== null ? (body as { message?: unknown; data?: unknown }) : {}
  const data =
    typeof parsed.data === 'object' && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {}
  const message = typeof parsed.message === 'string' ? parsed.message : `HTTP ${res.status}`
  return new ApiError(
    res.status,
    message,
    typeof data['code'] === 'string' ? data['code'] : null,
    data,
  )
}

export const createApiClient = (deps: ClientDeps) => {
  const getToken = () => deps.storage.getItem(ACCESS_TOKEN_KEY)
  const setToken = (token: string): void => deps.storage.setItem(ACCESS_TOKEN_KEY, token)
  const clearToken = (): void => deps.storage.removeItem(ACCESS_TOKEN_KEY)

  const url = (path: string, query?: Query): string => {
    const target = new URL(path, deps.baseUrl)
    Object.entries(query ?? {})
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .forEach(([key, value]) => target.searchParams.set(key, String(value)))
    return target.toString()
  }

  const send = async (path: string, init: ApiInit, token: string | null): Promise<Response> => {
    try {
      const json = init.body !== undefined
      return await deps.fetch(url(path, init.query), {
        method: init.method ?? (json ? 'POST' : 'GET'),
        headers: {
          ...(json ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(json ? { body: JSON.stringify(init.body) } : {}),
      })
    } catch {
      throw new NetworkError()
    }
  }

  const request = async <T>(path: string, init: ApiInit = {}): Promise<T> => {
    const res = await send(path, init, init.skipAuth ? null : getToken())

    if (res.status === 401 && !init.skipAuth) {
      clearToken()
      deps.onSessionEnded()
      throw new ApiError(401, 'Session ended', 'session_ended')
    }

    if (!res.ok) throw await toApiError(res)
    if (res.status === 204) return undefined as T
    return (await readBody(res)) as T
  }

  return {
    request,
    setToken,
    clearToken,
    hasSession: (): boolean => Boolean(getToken()),
  }
}

export type ApiClient = ReturnType<typeof createApiClient>
