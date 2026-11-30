import { defineEventHandler } from 'h3'
import { listSupplies } from '../../../utils/supplies'

/// GET /api/supplies — the table of «Прийом товару».
export default defineEventHandler(async () => ({ supplies: await listSupplies() }))
