/// What a supply on «Прийом товару» is:
///
///   expected   «Очікується» — its day has not come yet
///   receiving  «Приймається» — its day has come (or the storekeeper has
///              already started marking lines), the check is going on
///   accepted   «Прийнята» — the storekeeper has finished the check
///
/// «Очікується» turns into «Приймається» by itself on the day of arrival, so
/// the status is worked out on every read, never stored.

export type SupplyStatus = 'expected' | 'receiving' | 'accepted'

/// Days on the warehouse's calendar, not the server's.
const TIME_ZONE = 'Europe/Kyiv'

/// «2026-11-24» — today in Kyiv.
export const warehouseToday = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)

export const supplyStatus = (
  supply: Readonly<{ arrivesOn: string; acceptedAt: Date | null; received: number }>,
  today: string,
): SupplyStatus => {
  if (supply.acceptedAt) return 'accepted'
  // ISO dates compare as strings.
  if (supply.arrivesOn <= today || supply.received > 0) return 'receiving'
  return 'expected'
}

/// A supply line and a position are the same goods when their names match,
/// ignoring case and stray spaces.
export const sameGoods = (a: string, b: string): boolean =>
  a.trim().toLocaleLowerCase('uk') === b.trim().toLocaleLowerCase('uk')
