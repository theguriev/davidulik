import { defineEventHandler } from 'h3'
import { linkedSupply } from '../../../utils/supplies'

/// GET /api/issue/supply — «Привязане постачання за (дата)», or null.
export default defineEventHandler(async () => ({ supply: await linkedSupply() }))
