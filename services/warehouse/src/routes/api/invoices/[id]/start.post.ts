import { and, eq } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { invoices } from '../../../../schema'
import { requireUserId } from '../../../../utils/auth'
import { db } from '../../../../utils/db'
import { fail } from '../../../../utils/errors'
import { loadInvoice } from '../../../../utils/invoices'
import { idParam } from '../../../../utils/validation'

/// «Почати видачу»: waiting → active. The status is part of the WHERE, so two
/// storekeepers tapping the same row cannot both start it.
export default defineEventHandler(async (event) => {
  const id = idParam(event)
  const [started] = await db()
    .update(invoices)
    .set({ status: 'active', startedAt: new Date(), startedBy: requireUserId(event) })
    .where(and(eq(invoices.id, id), eq(invoices.status, 'waiting')))
    .returning({ id: invoices.id })

  if (!started) {
    // Tells «no such invoice» (404, from loadInvoice) from «already taken».
    await loadInvoice(id)
    throw fail(409, 'invoice_not_waiting', 'The invoice is not waiting to be issued')
  }
  return loadInvoice(id)
})
