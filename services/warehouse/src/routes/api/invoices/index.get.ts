import { asc, desc, eq, sql } from 'drizzle-orm'
import { defineEventHandler, getQuery } from 'h3'
import { invoices } from '../../../schema'
import { db } from '../../../utils/db'
import { fail } from '../../../utils/errors'
import { stateSchema } from '../../../utils/validation'

// Written with the table name spelled out: inside a single-table select
// drizzle renders `${invoices.id}` as a bare "id", which the subquery would
// resolve against its own tables.
const packCount = (onlyClosed: boolean) => sql<number>`(
  select count(*)::int
  from packs p
  join positions po on po.id = p.position_id
  join invoice_parts ip on ip.id = po.part_id
  where ip.invoice_id = invoices.id ${onlyClosed ? sql`and p.closed_at is not null` : sql``}
)`

/// GET /api/invoices?state=waiting|active|done — one tab of «Видача товару».
/// The queue is oldest first; work in progress and history are newest first.
export default defineEventHandler(async (event) => {
  const state = stateSchema.safeParse(getQuery(event)['state'])
  if (!state.success) throw fail(400, 'validation', 'state must be waiting, active or done')

  const order =
    state.data === 'waiting'
      ? asc(invoices.issuedAt)
      : state.data === 'active'
        ? desc(invoices.startedAt)
        : desc(invoices.finishedAt)

  const rows = await db()
    .select({
      id: invoices.id,
      number: invoices.number,
      clientName: invoices.clientName,
      city: invoices.city,
      issuedAt: invoices.issuedAt,
      status: invoices.status,
      startedAt: invoices.startedAt,
      finishedAt: invoices.finishedAt,
      packsTotal: packCount(false),
      packsClosed: packCount(true),
    })
    .from(invoices)
    .where(eq(invoices.status, state.data))
    .orderBy(order)

  return { invoices: rows }
})
