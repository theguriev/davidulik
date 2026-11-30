import { allClosed, allFinished, matchPack, nextStatus } from './invoice-state'

describe('nextStatus', () => {
  it('walks waiting → active → done', () => {
    expect(nextStatus('waiting', 'start')).toBe('active')
    expect(nextStatus('active', 'finish')).toBe('done')
  })

  it('cancelling an active issue puts it back in the queue', () => {
    expect(nextStatus('active', 'cancel')).toBe('waiting')
  })

  it('refuses everything else', () => {
    expect(nextStatus('active', 'start')).toBeNull()
    expect(nextStatus('done', 'start')).toBeNull()
    expect(nextStatus('waiting', 'cancel')).toBeNull()
    expect(nextStatus('done', 'cancel')).toBeNull()
    expect(nextStatus('waiting', 'finish')).toBeNull()
    expect(nextStatus('done', 'finish')).toBeNull()
  })
})

describe('allClosed / allFinished', () => {
  const at = new Date('2026-12-01T13:24:00Z')

  it('needs every pack closed', () => {
    expect(allClosed([{ closedAt: at }, { closedAt: at }])).toBe(true)
    expect(allClosed([{ closedAt: at }, { closedAt: null }])).toBe(false)
  })

  it('an empty part is never ready', () => {
    expect(allClosed([])).toBe(false)
    expect(allFinished([])).toBe(false)
  })

  it('needs every part finished', () => {
    expect(allFinished([{ finishedAt: at }])).toBe(true)
    expect(allFinished([{ finishedAt: at }, { finishedAt: null }])).toBe(false)
  })
})

describe('matchPack', () => {
  const packs = [
    { number: 1, barcode: '4820000000017' },
    { number: 2, barcode: '4820000000024' },
  ]

  it('finds a pack by its number on the position', () => {
    expect(matchPack(packs, ' 2 ')).toBe(packs[1])
  })

  it('finds a pack by its barcode', () => {
    expect(matchPack(packs, '4820000000017')).toBe(packs[0])
  })

  it('returns null for anything else', () => {
    expect(matchPack(packs, '3')).toBeNull()
    expect(matchPack(packs, 'abc')).toBeNull()
    expect(matchPack(packs, '4820000000099')).toBeNull()
  })
})
