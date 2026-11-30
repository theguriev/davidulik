import { count } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { invoices } from '../../../schema'
import { db } from '../../../utils/db'

/// GET /api/invoices/counts — the numbers on the three tabs.
export default defineEventHandler(async () => {
  const rows = await db()
    .select({ status: invoices.status, total: count() })
    .from(invoices)
    .groupBy(invoices.status)
  const of = (status: string): number => rows.find((row) => row.status === status)?.total ?? 0
  return { waiting: of('waiting'), active: of('active'), done: of('done') }
})
