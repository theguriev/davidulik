import { ApiError, NetworkError } from '@/api/client'
import { t } from '@/i18n'
import { errorText } from './errors'

describe('errorText', () => {
  it('names a lost connection', () => {
    expect(errorText(new NetworkError())).toBe(t.errors.network)
  })

  it('speaks by the service code, not its message', () => {
    expect(errorText(new ApiError(404, 'The barcode is not in the base', 'barcode_unknown'))).toBe(
      t.errors.barcodeUnknown,
    )
    expect(errorText(new ApiError(401, 'x', 'invalid_credentials'))).toBe(
      t.errors.invalidCredentials,
    )
  })

  it('names the pack that was already closed', () => {
    const error = new ApiError(409, 'x', 'pack_already_closed', {
      positionName: 'Тумба пончик',
      packNumber: 2,
    })
    expect(errorText(error)).toBe(t.errors.packAlreadyClosedNamed('Тумба пончик', 2))
    expect(errorText(new ApiError(409, 'x', 'pack_already_closed'))).toBe(
      t.errors.packAlreadyClosed,
    )
  })

  it('tells a broken server from an unknown refusal', () => {
    expect(errorText(new ApiError(503, 'x'))).toBe(t.errors.server)
    expect(errorText(new ApiError(418, 'x', 'teapot'))).toBe(t.errors.unknown)
    expect(errorText(new Error('boom'))).toBe(t.errors.unknown)
  })
})
