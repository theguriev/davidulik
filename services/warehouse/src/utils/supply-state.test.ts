import { sameGoods, supplyStatus, warehouseToday } from './supply-state'

describe('supplyStatus', () => {
  const today = '2026-11-24'

  it('waits for its day', () => {
    expect(supplyStatus({ arrivesOn: '2026-11-25', acceptedAt: null, received: 0 }, today)).toBe(
      'expected',
    )
  })

  it('is being received from its day on', () => {
    expect(supplyStatus({ arrivesOn: today, acceptedAt: null, received: 0 }, today)).toBe(
      'receiving',
    )
    expect(supplyStatus({ arrivesOn: '2026-11-20', acceptedAt: null, received: 0 }, today)).toBe(
      'receiving',
    )
  })

  it('is being received once a line is marked, even early', () => {
    expect(supplyStatus({ arrivesOn: '2026-11-30', acceptedAt: null, received: 1 }, today)).toBe(
      'receiving',
    )
  })

  it('is accepted once the check is finished', () => {
    const at = new Date('2026-11-24T10:00:00Z')
    expect(supplyStatus({ arrivesOn: '2026-11-30', acceptedAt: at, received: 0 }, today)).toBe(
      'accepted',
    )
  })
})

describe('warehouseToday', () => {
  it('counts days in Kyiv', () => {
    // 23:30 UTC on the 23rd is already the 24th in Kyiv.
    expect(warehouseToday(new Date('2026-11-23T23:30:00Z'))).toBe('2026-11-24')
  })
})

describe('sameGoods', () => {
  it('ignores case and spaces', () => {
    expect(sameGoods(' Тумба пончик', 'тумба ПОНЧИК ')).toBe(true)
    expect(sameGoods('Тумба пончик', 'Тумба')).toBe(false)
  })
})
