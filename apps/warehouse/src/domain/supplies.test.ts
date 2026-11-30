import type { SupplyItem } from '@/api/types'
import {
  filterItems,
  formatDay,
  localToday,
  receivedSplit,
  stockSplit,
  supplyShortage,
  supplyTotals,
} from './supplies'

const item = (over: Partial<SupplyItem>): SupplyItem => ({
  id: 'i',
  name: 'Тумба пончик',
  color: 'Білий',
  number: null,
  quantity: 1,
  received: 0,
  issuedFromNew: 0,
  ...over,
})

describe('receivedSplit', () => {
  it('is all red until something is marked', () => {
    expect(receivedSplit({ quantity: 1, received: 0 })).toEqual({
      remaining: 1,
      received: 0,
      surplus: 0,
    })
  })

  it('moves one from red to green per mark', () => {
    expect(receivedSplit({ quantity: 2, received: 1 })).toEqual({
      remaining: 1,
      received: 1,
      surplus: 0,
    })
  })

  it('counts marks beyond the expected as surplus', () => {
    expect(receivedSplit({ quantity: 2, received: 3 })).toEqual({
      remaining: 0,
      received: 2,
      surplus: 1,
    })
  })
})

describe('supply totals', () => {
  const items = [item({ quantity: 2, received: 3 }), item({ quantity: 4, received: 1 })]

  it('sums what is marked, capped per line, and the surplus apart', () => {
    expect(supplyTotals(items)).toEqual({ received: 3, expected: 6, surplus: 1 })
  })

  it('a surplus on one line does not cover a shortage on another', () => {
    expect(supplyShortage(items)).toBe(3)
  })
})

describe('filterItems', () => {
  const items = [
    item({ id: 'a', name: 'Тумба пончик', color: 'Білий' }),
    item({ id: 'b', name: 'Комод Лайт', color: 'Венге', number: 'KL-4' }),
  ]

  it('filters each column on its own, ignoring case', () => {
    expect(filterItems(items, { name: 'тумба', color: '', number: '' }).map((i) => i.id)).toEqual([
      'a',
    ])
    expect(filterItems(items, { name: '', color: '', number: 'kl' }).map((i) => i.id)).toEqual([
      'b',
    ])
  })

  it('an empty column never matches a filter on it', () => {
    expect(filterItems(items, { name: 'тумба', color: '', number: '1' })).toEqual([])
  })

  it('an empty filter keeps everything', () => {
    expect(filterItems(items, { name: ' ', color: '', number: '' })).toHaveLength(2)
  })
})

describe('stockSplit', () => {
  it('splits the quantity into shelf and new', () => {
    expect(stockSplit({ quantity: 3, newQuantity: 1 })).toEqual({ old: 2, fresh: 1 })
    expect(stockSplit({ quantity: 3, newQuantity: 0 })).toEqual({ old: 3, fresh: 0 })
    expect(stockSplit({ quantity: 3, newQuantity: 3 })).toEqual({ old: 0, fresh: 3 })
  })
})

describe('days', () => {
  it('formats a day without moving it', () => {
    expect(formatDay('2026-11-24')).toBe('24.11.2026')
  })

  it('takes today from the device clock', () => {
    expect(localToday(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})
