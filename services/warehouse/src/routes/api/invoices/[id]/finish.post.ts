import { and, eq } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { invoices } from '../../../../schema'
import { db } from '../../../../utils/db'
import { fail } from '../../../../utils/errors'
import { allFinished } from '../../../../utils/invoice-state'
import { loadInvoice } from '../../../../utils/invoices'
import { idParam } from '../../../../utils/validation'

/// «Завершити видачу»: active → done, once every part has been finished.
export default defineEventHandler(async (event) => {
  const id = idParam(event)
  const invoice = await loadInvoice(id)
  if (invoice.status !== 'active')
    throw fail(409, 'invoice_not_active', 'The invoice is not being issued')

  const parts = invoice.parts.map((part) => ({
    finishedAt: part.finishedAt ? new Date(part.finishedAt) : null,
  }))
  if (!allFinished(parts)) throw fail(409, 'parts_not_finished', 'Not every part is finished')

  const [done] = await db()
    .update(invoices)
    .set({ status: 'done', finishedAt: new Date() })
    .where(and(eq(invoices.id, id), eq(invoices.status, 'active')))
    .returning({ id: invoices.id })
  if (!done) throw fail(409, 'invoice_not_active', 'The invoice is not being issued')

  return loadInvoice(id)
})
