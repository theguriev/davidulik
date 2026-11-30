import { ApiError, NetworkError } from '@/api/client'
import { t } from '@/i18n'

/// A refusal of the service, in the storekeeper's words. The service's own
/// `message` is English and for logs; only `code` is branched on.
export const errorText = (error: unknown): string => {
  if (error instanceof NetworkError) return t.errors.network
  if (!(error instanceof ApiError)) return t.errors.unknown

  switch (error.code) {
    case 'invalid_credentials':
      return t.errors.invalidCredentials
    case 'invoice_not_waiting':
      return t.errors.invoiceNotWaiting
    case 'invoice_not_active':
      return t.errors.invoiceNotActive
    case 'parts_not_finished':
      return t.errors.partsNotFinished
    case 'part_not_ready':
      return t.errors.partNotReady
    case 'part_already_finished':
      return t.errors.partAlreadyFinished
    case 'barcode_unknown':
      return t.errors.barcodeUnknown
    case 'barcode_other_invoice':
      return t.errors.barcodeOtherInvoice
    case 'pack_unknown':
      return t.errors.packUnknown
    case 'pack_already_closed': {
      const { positionName, packNumber } = error.data
      return typeof positionName === 'string' && typeof packNumber === 'number'
        ? t.errors.packAlreadyClosedNamed(positionName, packNumber)
        : t.errors.packAlreadyClosed
    }
    case 'supply_accepted':
      return t.errors.supplyAccepted
    case 'no_linked_supply':
      return t.errors.noLinkedSupply
    case 'quantity_too_large':
      return t.errors.quantityTooLarge
    case 'validation':
      return t.errors.validation
    case 'not_found':
      return t.errors.notFound
    case 'session_ended':
      return t.errors.sessionEnded
    default:
      return error.status >= 500 ? t.errors.server : t.errors.unknown
  }
}
