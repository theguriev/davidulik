import {
  ACCESS_TOKEN_KEY,
  ApiError,
  createApiClient,
  NetworkError,
  type KeyValueStorage,
} from './client'

const memoryStorage = (
  initial: Record<string, string> = {},
): KeyValueStorage & { dump: () => Record<string, string> } => {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
    dump: () => Object.fromEntries(data),
  }
}

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const setup = (responses: Response[], stored: Record<string, string> = {}) => {
  const calls: { url: string; init: RequestInit }[] = []
  const storage = memoryStorage(stored)
  const ended = { count: 0 }
  const client = createApiClient({
    baseUrl: 'http://sklad.test',
    fetch: async (input, init) => {
      calls.push({ url: String(input), init: init ?? {} })
      const next = responses.shift()
      if (!next) throw new Error('unexpected request')
      return next
    },
    storage,
    onSessionEnded: () => {
      ended.count += 1
    },
  })
  return { client, calls, storage, ended }
}

describe('createApiClient', () => {
  it('sends the stored token and the query', async () => {
    const { client, calls } = setup([json(200, { invoices: [] })], { [ACCESS_TOKEN_KEY]: 'tok' })
    await client.request('/api/invoices', { query: { state: 'waiting', skip: undefined } })
    expect(calls[0]?.url).toBe('http://sklad.test/api/invoices?state=waiting')
    expect(calls[0]?.init.method).toBe('GET')
    expect((calls[0]?.init.headers as Record<string, string>)['Authorization']).toBe('Bearer tok')
  })

  it('posts a JSON body', async () => {
    const { client, calls } = setup([json(200, {})], { [ACCESS_TOKEN_KEY]: 'tok' })
    await client.request('/api/invoices/1/scan', { body: { barcode: '482' } })
    expect(calls[0]?.init.method).toBe('POST')
    expect(calls[0]?.init.body).toBe('{"barcode":"482"}')
  })

  it('turns a refusal into an ApiError with the service code and data', async () => {
    const { client } = setup(
      [
        json(409, {
          message: 'The pack is already closed',
          data: { code: 'pack_already_closed', packNumber: 2 },
        }),
      ],
      { [ACCESS_TOKEN_KEY]: 'tok' },
    )
    const error = await client.request('/api/x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 409,
      code: 'pack_already_closed',
      data: { packNumber: 2 },
    })
  })

  it('ends the session when the token is refused', async () => {
    const { client, storage, ended } = setup([json(401, {})], { [ACCESS_TOKEN_KEY]: 'old' })
    const error = await client.request('/api/auth/me').catch((e: unknown) => e)
    expect(error).toMatchObject({ status: 401, code: 'session_ended' })
    expect(storage.dump()).toEqual({})
    expect(ended.count).toBe(1)
    expect(client.hasSession()).toBe(false)
  })

  it('a 401 on sign-in is an answer, not the end of a session', async () => {
    const { client, calls, ended } = setup([json(401, { data: { code: 'invalid_credentials' } })], {
      [ACCESS_TOKEN_KEY]: 'tok',
    })
    const error = await client
      .request('/api/auth/login', { body: { login: 'a', password: 'b' }, skipAuth: true })
      .catch((e: unknown) => e)
    expect(error).toMatchObject({ status: 401, code: 'invalid_credentials' })
    expect(ended.count).toBe(0)
    expect((calls[0]?.init.headers as Record<string, string>)['Authorization']).toBeUndefined()
  })

  it('reports an unreachable server as NetworkError', async () => {
    const client = createApiClient({
      baseUrl: 'http://sklad.test',
      fetch: async () => {
        throw new TypeError('Failed to fetch')
      },
      storage: memoryStorage(),
      onSessionEnded: () => undefined,
    })
    await expect(client.request('/api/health')).rejects.toBeInstanceOf(NetworkError)
  })
})
