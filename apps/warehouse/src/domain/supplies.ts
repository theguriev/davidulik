import type { SupplyItem } from '@/api/types'

/// Pure rules of «Прийом товару» and of «Позиція з нового». The service keeps
/// the numbers; these decide how they are drawn.

/// The quantity cell of a supply line (Скрін 4.1):
///
///   remaining  red    — expected but not marked yet
///   received   green  — marked, up to what was expected
///   surplus    violet — marked beyond what was expected
///
/// Every «Відмітити 1 позицію» moves one from red to green; once red is gone,
/// the next ones are violet. Expected 2, marked 3 → green 2, violet 1.
export type ReceivedSplit = Readonly<{ remaining: number; received: number; surplus: number }>

export const receivedSplit = (
  item: Readonly<{ quantity: number; received: number }>,
): ReceivedSplit => ({
  remaining: Math.max(item.quantity - item.received, 0),
  received: Math.min(item.received, item.quantity),
  surplus: Math.max(item.received - item.quantity, 0),
})

/// What is still missing across the supply — what «Завершити прийом» warns of.
export const supplyShortage = (items: readonly SupplyItem[]): number =>
  items.reduce((sum, item) => sum + receivedSplit(item).remaining, 0)

/// What the footer of Скрін 4.1 adds up. A surplus on one line never covers
/// a shortage on another, so `received` counts each line up to its quantity.
export const supplyTotals = (
  items: readonly SupplyItem[],
): Readonly<{ received: number; expected: number; surplus: number }> => ({
  received: items.reduce((sum, item) => sum + receivedSplit(item).received, 0),
  expected: items.reduce((sum, item) => sum + item.quantity, 0),
  surplus: items.reduce((sum, item) => sum + receivedSplit(item).surplus, 0),
})

export type ItemFilter = Readonly<{ name: string; color: string; number: string }>

const has = (value: string | null, wanted: string): boolean =>
  wanted.trim() === '' ||
  (value ?? '').toLocaleLowerCase('uk').includes(wanted.trim().toLocaleLowerCase('uk'))

/// Name, colour and number are filtered each on its own; all three must match.
export const filterItems = (
  items: readonly SupplyItem[],
  filter: ItemFilter,
): readonly SupplyItem[] =>
  items.filter(
    (item) =>
      has(item.name, filter.name) &&
      has(item.color, filter.color) &&
      has(item.number, filter.number),
  )

/// The quantity cell of an invoice position (Скрін 3.21): grey — what was
/// already on the shelf, green — what came from the new supply.
export const stockSplit = (
  position: Readonly<{ quantity: number; newQuantity: number }>,
): Readonly<{ old: number; fresh: number }> => {
  const fresh = Math.min(Math.max(position.newQuantity, 0), position.quantity)
  return { old: position.quantity - fresh, fresh }
}

/// «2026-11-24» → «24.11.2026». A day without a time is never shifted by the
/// device's time zone, so it is formatted by hand.
export const formatDay = (day: string): string => {
  const [year, month, date] = day.split('-')
  return year && month && date ? `${date}.${month}.${year}` : day
}

/// Today on this device as «2026-11-24» — the default of «Дата постачання».
export const localToday = (now: Date = new Date()): string => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
