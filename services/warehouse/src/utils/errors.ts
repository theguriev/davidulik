import { createError } from 'h3'

/// Every refusal the app can branch on carries `data.code`; the message is for
/// logs and curl, the app shows its own words (apps/warehouse/src/domain/errors.ts).
export type ErrorCode =
  | 'validation'
  | 'unauthorized'
  | 'invalid_credentials'
  | 'not_found'
  | 'invoice_not_waiting'
  | 'invoice_not_active'
  | 'parts_not_finished'
  | 'part_not_ready'
  | 'part_already_finished'
  | 'barcode_unknown'
  | 'barcode_other_invoice'
  | 'pack_unknown'
  | 'pack_already_closed'
  | 'supply_accepted'
  | 'no_linked_supply'
  | 'quantity_too_large'

export const fail = (
  statusCode: number,
  code: ErrorCode,
  message: string,
  data: Record<string, unknown> = {},
) => createError({ statusCode, statusMessage: code, message, data: { ...data, code } })
