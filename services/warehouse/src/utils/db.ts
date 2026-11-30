import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../schema'

const createDbClient = (url: string) => drizzle(postgres(url, { max: 10 }), { schema })

export type DbClient = ReturnType<typeof createDbClient>
export type Tx = Parameters<Parameters<DbClient['transaction']>[0]>[0]

let _db: DbClient | null = null

/// Lazy, so importing a route (type-check, unit tests) never opens a socket.
export const db = (): DbClient => {
  if (_db) return _db
  const url = process.env['WAREHOUSE_DATABASE_URL']
  if (!url) throw new Error('WAREHOUSE_DATABASE_URL is required')
  _db = createDbClient(url)
  return _db
}
