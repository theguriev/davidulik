import type { Invoice, InvoicePart, Pack, Position } from '@/api/types'
import {
  footerAction,
  openPackNumbers,
  packProgress,
  partReady,
  positionClosedAt,
  visibleParts,
} from './invoices'

const pack = (number: number, closedAt: string | null = null): Pack => ({
  id: `pack-${number}-${closedAt ?? 'open'}`,
  number,
  closedAt,
  closedVia: closedAt ? 'scan' : null,
})

const position = (name: string, packs: Pack[]): Position => ({
  id: name,
  name,
  quantity: 1,
  newQuantity: 0,
  packs,
})

const part = (
  number: number,
  positions: Position[],
  finishedAt: string | null = null,
): InvoicePart => ({
  id: `part-${number}`,
  number,
  finishedAt,
  positions,
})

const invoice = (parts: InvoicePart[], status: Invoice['status'] = 'active'): Invoice => ({
  id: 'inv',
  number: 2345,
  clientName: 'Ібрагім Пупкін Іванович',
  city: 'Арханово',
  issuedAt: '2026-12-01T10:34:00.000Z',
  status,
  startedAt: '2026-12-01T11:10:00.000Z',
  finishedAt: null,
  parts,
})

const T1 = '2026-12-01T11:18:00.000Z'
const T2 = '2026-12-01T11:24:00.000Z'

describe('packProgress', () => {
  it('counts closed packs across positions', () => {
    const positions = [position('a', [pack(1, T1), pack(2)]), position('b', [pack(1, T2)])]
    expect(packProgress(positions)).toEqual({ closed: 2, total: 3 })
  })
})

describe('positionClosedAt', () => {
  it('is null while a pack is open', () => {
    expect(positionClosedAt(position('a', [pack(1, T1), pack(2)]))).toBeNull()
  })

  it('is the moment the last pack was closed', () => {
    expect(positionClosedAt(position('a', [pack(1, T2), pack(2, T1)]))).toBe(T2)
  })

  it('a position without packs never closes', () => {
    expect(positionClosedAt(position('a', []))).toBeNull()
  })
})

describe('openPackNumbers', () => {
  it('lists the packs still to close', () => {
    expect(openPackNumbers(position('a', [pack(1, T1), pack(2), pack(3)]))).toEqual([2, 3])
  })
})

describe('partReady', () => {
  it('needs every pack of every position', () => {
    expect(partReady(part(1, [position('a', [pack(1, T1)]), position('b', [pack(1, T2)])]))).toBe(
      true,
    )
    expect(partReady(part(1, [position('a', [pack(1, T1)]), position('b', [pack(1)])]))).toBe(false)
    expect(partReady(part(1, []))).toBe(false)
  })
})

describe('visibleParts', () => {
  const inv = invoice([part(1, []), part(2, [])])

  it('«Усі» shows every part', () => {
    expect(visibleParts(inv, 'all')).toHaveLength(2)
  })

  it('a part id shows that part', () => {
    expect(visibleParts(inv, 'part-2').map((p) => p.number)).toEqual([2])
  })

  it('a stale id falls back to everything', () => {
    expect(visibleParts(inv, 'gone')).toHaveLength(2)
  })
})

describe('footerAction', () => {
  const open = part(1, [position('a', [pack(1, T1), pack(2)])])
  const ready = part(2, [position('b', [pack(1, T1)])])
  const finished = part(3, [position('c', [pack(1, T1)])], T2)

  it('offers nothing outside an issue in progress', () => {
    expect(footerAction(invoice([ready], 'waiting'), 'all')).toEqual({ kind: 'none' })
    expect(footerAction(invoice([finished], 'done'), 'all')).toEqual({ kind: 'none' })
  })

  it('waits, counting the open packs in view', () => {
    expect(footerAction(invoice([open, finished]), 'all')).toEqual({ kind: 'wait', remaining: 1 })
  })

  it('finishes every ready part under «Усі»', () => {
    const second = { ...ready, id: 'part-4', number: 4 }
    expect(footerAction(invoice([open, ready, second, finished]), 'all')).toEqual({
      kind: 'finishParts',
      partIds: ['part-2', 'part-4'],
    })
  })

  it('acts only on the part in view', () => {
    expect(footerAction(invoice([open, ready]), 'part-1')).toEqual({ kind: 'wait', remaining: 1 })
    expect(footerAction(invoice([open, ready]), 'part-2')).toEqual({
      kind: 'finishParts',
      partIds: ['part-2'],
    })
  })

  it('a finished part in view has nothing left to do while others are open', () => {
    expect(footerAction(invoice([open, finished]), 'part-3')).toEqual({
      kind: 'wait',
      remaining: 0,
    })
  })

  it('finishes the issue once every part is finished', () => {
    expect(footerAction(invoice([finished]), 'all')).toEqual({ kind: 'finishInvoice' })
    expect(footerAction(invoice([finished]), 'part-3')).toEqual({ kind: 'finishInvoice' })
  })
})
