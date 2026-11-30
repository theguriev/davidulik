import { defineEventHandler } from 'h3'
import { loadInvoice } from '../../../../utils/invoices'
import { idParam } from '../../../../utils/validation'

export default defineEventHandler((event) => loadInvoice(idParam(event)))
